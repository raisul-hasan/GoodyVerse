import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { appendAudit } from "../audit/service";
import {
  CatalogError,
  EditConflictError,
  entityIdSchema,
  parseCatalogInput,
  productSaveSchema,
  productSnapshotSchema,
  productTypeSchema,
  type ProductSnapshot,
} from "./schemas";

export async function getCatalogSummary(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "catalog.read");
    const [products, drafts, media] = await Promise.all([
      transaction.product.count(),
      transaction.product.count({ where: { status: "draft" } }),
      transaction.mediaAsset.count({ where: { status: "ready" } }),
    ]);
    return { products, drafts, media };
  });
}

export async function createProductDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(
    z.strictObject({ type: productTypeSchema }),
    input,
  );
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "catalog.create",
    );
    const product = await transaction.product.create({
      data: {
        type: parsed.type,
        createdById: actor.user.id,
        updatedById: actor.user.id,
      },
    });
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "catalog.create",
      entity: "product",
      entityId: product.id,
      after: { version: 0, status: "draft" },
    });
    return { id: product.id };
  });
}

export async function listProductDrafts(
  sessionId: string,
  search = "",
  database: DatabaseClient = getDatabase(),
) {
  const query = parseCatalogInput(z.string().trim().max(200), search);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "catalog.read");
    return transaction.product.findMany({
      where: query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              {
                variants: {
                  some: { sku: { contains: query, mode: "insensitive" } },
                },
              },
            ],
          }
        : {},
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        version: true,
        publishedSlug: true,
        updatedAt: true,
        _count: { select: { variants: true } },
      },
    });
  });
}

export async function getProductDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const id = parseCatalogInput(entityIdSchema, input);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "catalog.read");
    const product = await transaction.product.findUnique({
      where: { id },
      include: {
        snapshots: { orderBy: { revision: "desc" }, take: 1 },
        variants: { select: { id: true, stock: true } },
      },
    });
    if (!product) throw new CatalogError("This product could not be found.");
    const snapshot = product.snapshots[0];
    const draft = snapshot
      ? parseCatalogInput(productSnapshotSchema, snapshot.data)
      : productSnapshotSchema.strip().parse({
          ...product,
          schema: 1,
          categoryIds: [],
          tagIds: [],
          variants: [],
          images: [],
        });
    return {
      draft,
      version: product.version,
      status: product.status,
      publishedSlug: product.publishedSlug,
      stock: product.variants,
    };
  });
}

export async function saveProductDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(productSaveSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "catalog.update",
    );
    const existing = await transaction.product.findUnique({
      where: { id: parsed.id },
      include: { variants: { select: { id: true } } },
    });
    if (!existing) throw new CatalogError("This product could not be found.");
    const variantIds = new Set(existing.variants.map((variant) => variant.id));
    if (
      parsed.variants.some(
        (variant) => variant.id && !variantIds.has(variant.id),
      )
    )
      throw new CatalogError(
        "A selected variant does not belong to this product.",
      );
    const categoryCount = await transaction.category.count({
      where: {
        id: { in: parsed.categoryIds },
        type: parsed.type,
        status: { not: "archived" },
      },
    });
    const tagCount = await transaction.tag.count({
      where: { id: { in: parsed.tagIds }, status: { not: "archived" } },
    });
    if (
      categoryCount !== parsed.categoryIds.length ||
      tagCount !== parsed.tagIds.length
    )
      throw new CatalogError(
        "Choose current categories of the matching type and current tags.",
      );
    if (
      parsed.authorId &&
      !(await transaction.author.findFirst({
        where: { id: parsed.authorId, status: { not: "archived" } },
        select: { id: true },
      }))
    )
      throw new CatalogError("Choose a current author.");
    const { id, version, variants, images, categoryIds, tagIds, ...fields } =
      parsed;
    const preservePublished = existing.status === "published";
    const changed = await transaction.product.updateMany({
      where: { id, version },
      data: {
        ...fields,
        ...(preservePublished ? { authorId: existing.authorId } : {}),
        version: { increment: 1 },
        updatedById: actor.user.id,
        ...(existing.status === "archived" ? { status: "draft" } : {}),
      },
    });
    if (changed.count !== 1) throw new EditConflictError();
    // On a live product, queryable price/availability fields represent its
    // published revision. Private edits are held only in the saved snapshot.
    if (!preservePublished)
      await transaction.variant.updateMany({
        where: { productId: id },
        data: { isActive: false },
      });
    const savedVariants: ProductSnapshot["variants"] = [];
    for (const [sortOrder, variant] of variants.entries()) {
      const {
        id: variantId = randomUUID(),
        price,
        compareAtPrice,
        ...variantFields
      } = variant;
      const data = {
        ...variantFields,
        pricePoisha: price,
        compareAtPricePoisha: compareAtPrice,
        sortOrder,
      };
      const saved = await transaction.variant.upsert({
        where: { id: variantId },
        create: {
          ...data,
          id: variantId,
          productId: id,
          ...(preservePublished ? { isActive: false } : {}),
        },
        update: preservePublished
          ? {
              sku: data.sku,
              weightGrams: data.weightGrams,
              lowStockThreshold: data.lowStockThreshold,
              sortOrder,
            }
          : data,
      });
      savedVariants.push({
        id: saved.id,
        ...variantFields,
        pricePoisha: price,
        compareAtPricePoisha: compareAtPrice,
      });
    }
    const currentIds = new Set(savedVariants.map((variant) => variant.id));
    if (
      images.some(
        (image) => image.variantId && !currentIds.has(image.variantId),
      )
    )
      throw new CatalogError(
        "Associate images only with this draft's variants.",
      );
    const mediaIds = [
      ...new Set([
        ...images.map((image) => image.mediaAssetId),
        ...fields.description.flatMap((block) =>
          block.type === "image" ? [block.mediaAssetId] : [],
        ),
      ]),
    ];
    const media = await transaction.mediaAsset.findMany({
      where: { id: { in: mediaIds }, status: "ready" },
      select: {
        id: true,
        alt: true,
        caption: true,
        width: true,
        height: true,
        focalX: true,
        focalY: true,
      },
    });
    if (media.length !== mediaIds.length)
      throw new CatalogError("Choose ready images from the media library.");
    const byId = new Map(media.map((item) => [item.id, item]));
    const savedImages = images.map((image) => {
      const item = byId.get(image.mediaAssetId)!;
      return {
        ...image,
        alt: item.alt,
        caption: item.caption,
        width: item.width,
        height: item.height,
        focalX: item.focalX,
        focalY: item.focalY,
      };
    });
    // Association rows retain history. The latest immutable revision defines draft selection;
    // the separate published pointer defines public selection. Unlinking needs no DELETE.
    for (const categoryId of categoryIds)
      await transaction.productCategory.upsert({
        where: { productId_categoryId: { productId: id, categoryId } },
        create: { productId: id, categoryId },
        update: {},
      });
    for (const tagId of tagIds)
      await transaction.productTag.upsert({
        where: { productId_tagId: { productId: id, tagId } },
        create: { productId: id, tagId },
        update: {},
      });
    await transaction.productImage.updateMany({
      where: { productId: id },
      data: { isPrimary: false },
    });
    for (const [sortOrder, image] of images.entries()) {
      const old = await transaction.productImage.findFirst({
        where: {
          productId: id,
          mediaAssetId: image.mediaAssetId,
          variantId: image.variantId,
        },
        select: { id: true },
      });
      if (old)
        await transaction.productImage.update({
          where: { id: old.id },
          data: { sortOrder, isPrimary: image.isPrimary },
        });
      else
        await transaction.productImage.create({
          data: { ...image, productId: id, sortOrder },
        });
    }
    const snapshot = productSnapshotSchema.strip().parse({
      ...parsed,
      schema: 1,
      variants: savedVariants,
      images: savedImages,
      media: media.map(({ id: mediaAssetId, ...details }) => ({
        mediaAssetId,
        ...details,
      })),
    });
    const revision = await transaction.publicationSnapshot.create({
      data: {
        productId: id,
        createdById: actor.user.id,
        revision: version + 1,
        data: snapshot,
      },
    });
    await transaction.contentRevision.create({
      data: {
        snapshotId: revision.id,
        actorId: actor.user.id,
        revisionNumber: version + 1,
      },
    });
    for (const mediaAssetId of mediaIds)
      await transaction.mediaUsage.create({
        data: { snapshotId: revision.id, mediaAssetId, usageRole: "draft" },
      });
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "catalog.update",
      entity: "product",
      entityId: id,
      before: { version: existing.version, status: existing.status },
      after: {
        version: version + 1,
        changedFields: [
          "title",
          "slug",
          "summary",
          "description",
          "variants",
          "images",
          "categories",
          "tags",
        ],
      },
    });
    return { id, version: version + 1 };
  });
}
