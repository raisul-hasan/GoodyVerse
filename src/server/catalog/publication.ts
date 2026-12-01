import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import {
  CatalogError,
  EditConflictError,
  parseCatalogInput,
  productSnapshotSchema,
  publicationInputSchema,
  taxonomySnapshotSchema,
} from "./schemas";

export async function getProductPreview(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(publicationInputSchema, input);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "catalog.preview");
    const product = await transaction.product.findUnique({
      where: { id: parsed.id },
      include: {
        snapshots: { orderBy: { revision: "desc" }, take: 1 },
        variants: { select: { id: true, stock: true } },
      },
    });
    if (!product) throw new CatalogError("This product could not be found.");
    if (product.version !== parsed.version) throw new EditConflictError();
    const draft = parseCatalogInput(
      productSnapshotSchema,
      product.snapshots[0]?.data,
    );
    return { draft, stock: product.variants };
  });
}

export async function publishProduct(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(publicationInputSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "catalog.publish",
    );
    const product = await transaction.product.findUnique({
      where: { id: parsed.id },
      include: { snapshots: { orderBy: { revision: "desc" }, take: 1 } },
    });
    if (!product) throw new CatalogError("This product could not be found.");
    if (product.version !== parsed.version) throw new EditConflictError();
    const draft = parseCatalogInput(
      productSnapshotSchema,
      product.snapshots[0]?.data,
    );
    if (
      !draft.title ||
      !draft.slug ||
      !draft.summary ||
      !draft.description.length
    )
      throw new CatalogError(
        "Add a title, URL slug, summary and description before publishing.",
      );
    const active = draft.variants.filter((variant) => variant.isActive);
    if (
      !active.length ||
      (draft.type === "book" &&
        active.some(
          (variant) => !variant.edition?.trim() || !variant.format?.trim(),
        ))
    )
      throw new CatalogError(
        "Add an active variant with a unique SKU and price; book variants also need edition and format.",
      );
    if (
      (await transaction.variant.count({
        where: {
          id: { in: active.map((variant) => variant.id) },
          productId: draft.id,
        },
      })) !== active.length
    )
      throw new CatalogError("The draft contains an unavailable variant.");
    const activeIds = new Set(active.map((variant) => variant.id));
    const images = draft.images.filter(
      (image) => !image.variantId || activeIds.has(image.variantId),
    );
    if (
      images.filter((image) => image.variantId === null && image.isPrimary)
        .length !== 1
    )
      throw new CatalogError(
        "Choose one primary product image with descriptive alt text.",
      );
    if (!draft.categoryIds.length)
      throw new CatalogError("Choose at least one published category.");
    const categories = await transaction.category.findMany({
      where: {
        id: { in: draft.categoryIds },
        status: "published",
        publishedAt: { lte: new Date() },
      },
      include: { publishedSnapshot: true },
    });
    if (
      categories.length !== draft.categoryIds.length ||
      categories.some(
        (category) =>
          !category.publishedSnapshot ||
          parseCatalogInput(
            taxonomySnapshotSchema,
            category.publishedSnapshot.data,
          ).type !== draft.type,
      )
    )
      throw new CatalogError(
        "Publish the selected categories with the matching product type first.",
      );
    if (
      (await transaction.tag.count({
        where: {
          id: { in: draft.tagIds },
          status: "published",
          publishedAt: { lte: new Date() },
        },
      })) !== draft.tagIds.length
    )
      throw new CatalogError("Publish the selected tags first.");
    if (
      (draft.type === "book" && !draft.authorId) ||
      (draft.authorId &&
        !(await transaction.author.findFirst({
          where: {
            id: draft.authorId,
            status: "published",
            publishedAt: { lte: new Date() },
          },
          select: { id: true },
        })))
    )
      throw new CatalogError("Choose and publish the book's author first.");
    const mediaIds = [
      ...new Set([
        ...images.map((image) => image.mediaAssetId),
        ...draft.description.flatMap((block) =>
          block.type === "image" ? [block.mediaAssetId] : [],
        ),
      ]),
    ];
    if (
      (await transaction.mediaAsset.count({
        where: { id: { in: mediaIds }, status: "ready" },
      })) !== mediaIds.length
    )
      throw new CatalogError(
        "Every published image must be ready in the media library.",
      );
    const data = productSnapshotSchema.parse({
      ...draft,
      // Retain inactive options for later admin reactivation. Public DTOs and
      // query projections expose only options explicitly active in this revision.
      variants: draft.variants,
      images,
      media: draft.media.filter((item) => mediaIds.includes(item.mediaAssetId)),
    });
    // Claim the product row before touching variants, matching Save Draft's
    // product-then-variant lock order. The pointer and projection commit together.
    const claimed = await transaction.product.updateMany({
      where: { id: product.id, version: parsed.version },
      data: { version: { increment: 1 }, updatedById: actor.user.id },
    });
    if (claimed.count !== 1) throw new EditConflictError();
    await transaction.variant.updateMany({
      where: { productId: product.id },
      data: { isActive: false },
    });
    for (const variant of active) {
      const projected = await transaction.variant.updateMany({
        where: { id: variant.id, productId: product.id },
        data: {
          pricePoisha: variant.pricePoisha,
          compareAtPricePoisha: variant.compareAtPricePoisha,
          availability: variant.availability,
          edition: variant.edition,
          format: variant.format,
          color: variant.color,
          size: variant.size,
          isActive: true,
        },
      });
      if (projected.count !== 1)
        throw new CatalogError("The draft contains an unavailable variant.");
    }
    const snapshot = await transaction.publicationSnapshot.create({
      data: {
        productId: product.id,
        createdById: actor.user.id,
        revision: parsed.version + 1,
        data,
      },
    });
    await transaction.contentRevision.create({
      data: {
        snapshotId: snapshot.id,
        actorId: actor.user.id,
        revisionNumber: parsed.version + 1,
      },
    });
    for (const mediaAssetId of mediaIds)
      await transaction.mediaUsage.create({
        data: { mediaAssetId, snapshotId: snapshot.id, usageRole: "published" },
      });
    const changed = await transaction.product.updateMany({
      where: { id: product.id, version: parsed.version + 1 },
      data: {
        status: "published",
        publishedAt: new Date(),
        publishedSlug: draft.slug,
        publishedSnapshotId: snapshot.id,
        authorId: draft.authorId,
        updatedById: actor.user.id,
      },
    });
    if (changed.count !== 1) throw new EditConflictError();
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "catalog.publish",
      entity: "product",
      entityId: product.id,
      before: { status: product.status, version: product.version },
      after: {
        status: "published",
        version: parsed.version + 1,
        publicationId: snapshot.id,
      },
    });
    return { id: product.id, version: parsed.version + 1, slug: draft.slug };
  });
}

export async function archiveProduct(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(publicationInputSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "catalog.archive",
    );
    const changed = await transaction.product.updateMany({
      where: { id: parsed.id, version: parsed.version },
      data: {
        status: "archived",
        version: { increment: 1 },
        updatedById: actor.user.id,
      },
    });
    if (changed.count !== 1) throw new EditConflictError();
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "catalog.archive",
      entity: "product",
      entityId: parsed.id,
      after: { status: "archived", version: parsed.version + 1 },
    });
    return { id: parsed.id, version: parsed.version + 1 };
  });
}
