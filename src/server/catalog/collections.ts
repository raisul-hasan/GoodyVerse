import "server-only";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import {
  CatalogError,
  EditConflictError,
  entityIdSchema,
  parseCatalogInput,
  collectionSaveSchema,
  collectionSnapshotSchema,
  collectionPublicationSchema,
  type CollectionSnapshot,
} from "./schemas";
import { z } from "zod";

async function currentCollection(
  transaction: Prisma.TransactionClient,
  id: string,
) {
  const row = await transaction.collection.findUnique({
    where: { id },
    include: { snapshots: { orderBy: { revision: "desc" }, take: 1 } },
  });
  if (!row) throw new CatalogError("This collection could not be found.");
  return row;
}
async function collectionMedia(
  transaction: Prisma.TransactionClient,
  draft: {
    imageMediaId: string | null;
    description: CollectionSnapshot["description"];
  },
) {
  const ids = [
    ...new Set([
      ...(draft.imageMediaId ? [draft.imageMediaId] : []),
      ...draft.description.flatMap((block) =>
        block.type === "image" ? [block.mediaAssetId] : [],
      ),
    ]),
  ];
  const media = await transaction.mediaAsset.findMany({
    where: { id: { in: ids }, status: "ready" },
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
  if (media.length !== ids.length)
    throw new CatalogError("Choose ready images from the media library.");
  return media.map(({ id, ...details }) => ({ mediaAssetId: id, ...details }));
}
async function recordRevision(
  transaction: Prisma.TransactionClient,
  actorId: string,
  draft: CollectionSnapshot,
  revision: number,
  published: boolean,
) {
  const snapshot = await transaction.publicationSnapshot.create({
    data: {
      collectionId: draft.id,
      createdById: actorId,
      revision,
      data: draft,
    },
  });
  await transaction.contentRevision.create({
    data: { snapshotId: snapshot.id, actorId, revisionNumber: revision },
  });
  for (const media of draft.media)
    await transaction.mediaUsage.create({
      data: {
        snapshotId: snapshot.id,
        mediaAssetId: media.mediaAssetId,
        usageRole: published ? "published" : "draft",
      },
    });
  return snapshot;
}
export async function saveCollectionDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(collectionSaveSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "collection.write",
    );
    const old = parsed.id
      ? await currentCollection(transaction, parsed.id)
      : null;
    if (
      (!old && parsed.version !== 0) ||
      (old && old.version !== parsed.version)
    )
      throw new EditConflictError();
    if (
      (await transaction.product.count({
        where: { id: { in: parsed.productIds }, status: { not: "archived" } },
      })) !== parsed.productIds.length
    )
      throw new CatalogError("Choose current products for this collection.");
    const media = await collectionMedia(transaction, parsed);
    const data = {
      name: parsed.name,
      slug: parsed.slug,
      description: parsed.description,
      imageMediaId: parsed.imageMediaId,
      sortOrder: parsed.sortOrder,
      isFeatured: parsed.isFeatured,
      updatedById: actor.user.id,
      ...(old?.status === "archived" ? { status: "draft" as const } : {}),
    };
    let id: string;
    if (old) {
      id = old.id;
      const changed = await transaction.collection.updateMany({
        where: { id, version: parsed.version },
        data: { ...data, version: { increment: 1 } },
      });
      if (changed.count !== 1) throw new EditConflictError();
    } else {
      id = (
        await transaction.collection.create({
          data: { ...data, createdById: actor.user.id, version: 1 },
        })
      ).id;
    }
    const draft = collectionSnapshotSchema
      .strip()
      .parse({ ...parsed, id, schema: 1, media });
    // Historical memberships are retained. Only the selected revision defines current ordering.
    for (const [sortOrder, productId] of parsed.productIds.entries()) {
      await transaction.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: id, productId } },
        create: { collectionId: id, productId, sortOrder },
        update: { sortOrder },
      });
    }
    await recordRevision(
      transaction,
      actor.user.id,
      draft,
      parsed.version + 1,
      false,
    );
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "collection.write",
      entity: "collection",
      entityId: id,
      after: {
        version: parsed.version + 1,
        changedFields: [
          "name",
          "slug",
          "description",
          "imageMediaId",
          "items",
          "sortOrder",
          "isFeatured",
        ],
      },
    });
    return { id, version: parsed.version + 1 };
  });
}
export async function getCollectionDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const id = parseCatalogInput(entityIdSchema, input);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "collection.read");
    const row = await currentCollection(transaction, id);
    const draft = parseCatalogInput(
      collectionSnapshotSchema,
      row.snapshots[0]?.data,
    );
    const products = await transaction.product.findMany({
      where: { id: { in: draft.productIds } },
      select: { id: true, title: true, status: true },
    });
    return {
      id,
      version: row.version,
      status: row.status,
      publishedSlug: row.publishedSlug,
      draft,
      products,
    };
  });
}
export async function listCollectionDrafts(
  sessionId: string,
  search = "",
  database: DatabaseClient = getDatabase(),
) {
  const query = parseCatalogInput(z.string().trim().max(200), search);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "collection.read");
    return transaction.collection.findMany({
      where: query ? { name: { contains: query, mode: "insensitive" } } : {},
      select: {
        id: true,
        name: true,
        status: true,
        version: true,
        updatedAt: true,
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: 100,
    });
  });
}
export async function setCollectionPublication(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(collectionPublicationSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "collection.publish",
    );
    const old = await currentCollection(transaction, parsed.id);
    if (old.version !== parsed.version) throw new EditConflictError();
    let publication: { id: string } | null = null;
    let slug: string | null = null;
    if (parsed.operation === "publish") {
      const draft = parseCatalogInput(
        collectionSnapshotSchema,
        old.snapshots[0]?.data,
      );
      if (!draft.slug)
        throw new CatalogError("Add a URL slug before publishing.");
      slug = draft.slug;
      if (
        (await transaction.product.count({
          where: {
            id: { in: draft.productIds },
            status: "published",
            publishedAt: { lte: new Date() },
            publishedSnapshotId: { not: null },
          },
        })) !== draft.productIds.length
      )
        throw new CatalogError(
          "Publish the selected products before publishing this collection.",
        );
      await collectionMedia(transaction, draft);
      publication = await recordRevision(
        transaction,
        actor.user.id,
        draft,
        parsed.version + 1,
        true,
      );
    }
    const status =
      parsed.operation === "publish"
        ? ("published" as const)
        : ("archived" as const);
    const changed = await transaction.collection.updateMany({
      where: { id: parsed.id, version: parsed.version },
      data: {
        status,
        version: { increment: 1 },
        updatedById: actor.user.id,
        ...(publication
          ? {
              publishedSnapshotId: publication.id,
              publishedSlug: slug,
              publishedAt: new Date(),
            }
          : {}),
      },
    });
    if (changed.count !== 1) throw new EditConflictError();
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "collection.publish",
      entity: "collection",
      entityId: parsed.id,
      before: { version: old.version, status: old.status },
      after: {
        version: parsed.version + 1,
        status,
        ...(publication ? { publicationId: publication.id } : {}),
      },
    });
    return { id: parsed.id, version: parsed.version + 1 };
  });
}
