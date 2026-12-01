import "server-only";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import {
  CatalogError,
  EditConflictError,
  parseCatalogInput,
  taxonomySaveSchema,
  taxonomySnapshotSchema,
  taxonomyPublicationSchema,
  entityIdSchema,
  type TaxonomySnapshot,
} from "./schemas";
import { z } from "zod";

export async function getTaxonomyDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(
    z.strictObject({
      kind: z.enum(["author", "category", "tag"]),
      id: entityIdSchema,
    }),
    input,
  );
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "taxonomy.read");
    const row = await currentTaxonomy(transaction, parsed.kind, parsed.id);
    return {
      version: row.version,
      draft: parseCatalogInput(taxonomySnapshotSchema, row.snapshots[0]?.data),
    };
  });
}

async function currentTaxonomy(
  transaction: Prisma.TransactionClient,
  kind: TaxonomySnapshot["kind"],
  id: string,
) {
  const include = {
    snapshots: { orderBy: { revision: "desc" as const }, take: 1 },
  };
  const row =
    kind === "author"
      ? await transaction.author.findUnique({ where: { id }, include })
      : kind === "category"
        ? await transaction.category.findUnique({ where: { id }, include })
        : await transaction.tag.findUnique({ where: { id }, include });
  if (!row) throw new CatalogError("This catalog item could not be found.");
  return row;
}
async function checkTaxonomyMedia(
  transaction: Prisma.TransactionClient,
  draft: TaxonomySnapshot,
) {
  const ids = [
    ...new Set([
      ...(draft.imageMediaId ? [draft.imageMediaId] : []),
      ...draft.description.flatMap((block) =>
        block.type === "image" ? [block.mediaAssetId] : [],
      ),
    ]),
  ];
  if (
    (await transaction.mediaAsset.count({
      where: { id: { in: ids }, status: "ready" },
    })) !== ids.length
  )
    throw new CatalogError("Choose ready images from the media library.");
  return ids;
}
async function checkCategoryParent(
  transaction: Prisma.TransactionClient,
  draft: TaxonomySnapshot,
  published: boolean,
) {
  if (draft.kind !== "category" || !draft.parentId) return;
  const seen = new Set([draft.id]);
  let parent: string | null = draft.parentId;
  while (parent) {
    if (seen.has(parent) || seen.size > 100)
      throw new CatalogError("A category cannot be its own ancestor.");
    seen.add(parent);
    const row: Prisma.CategoryGetPayload<{
      include: { publishedSnapshot: true };
    }> | null = await transaction.category.findUnique({
      where: { id: parent },
      include: { publishedSnapshot: true },
    });
    if (!row || row.type !== draft.type || row.status === "archived")
      throw new CatalogError(
        "Choose a current parent category of the same type.",
      );
    if (published) {
      if (row.status !== "published" || !row.publishedSnapshot)
        throw new CatalogError("Publish the parent category first.");
      const live: TaxonomySnapshot = parseCatalogInput(
        taxonomySnapshotSchema,
        row.publishedSnapshot.data,
      );
      if (live.type !== draft.type)
        throw new CatalogError(
          "The published parent category must have the same type.",
        );
      parent = live.parentId;
    } else parent = row.parentId;
  }
}
async function recordTaxonomyRevision(
  transaction: Prisma.TransactionClient,
  actorId: string,
  draft: TaxonomySnapshot,
  revision: number,
  published: boolean,
) {
  const source =
    draft.kind === "author"
      ? { authorId: draft.id }
      : draft.kind === "category"
        ? { categoryId: draft.id }
        : { tagId: draft.id };
  const snapshot = await transaction.publicationSnapshot.create({
    data: { ...source, createdById: actorId, revision, data: draft },
  });
  await transaction.contentRevision.create({
    data: { snapshotId: snapshot.id, actorId, revisionNumber: revision },
  });
  for (const mediaAssetId of await checkTaxonomyMedia(transaction, draft))
    await transaction.mediaUsage.create({
      data: {
        snapshotId: snapshot.id,
        mediaAssetId,
        usageRole: published ? "published" : "draft",
      },
    });
  return snapshot;
}

export async function saveTaxonomyDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(taxonomySaveSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "taxonomy.write",
    );
    const old = parsed.id
      ? await currentTaxonomy(transaction, parsed.kind, parsed.id)
      : null;
    if (
      (!old && parsed.version !== 0) ||
      (old && old.version !== parsed.version)
    )
      throw new EditConflictError();
    const common = {
      name: parsed.name,
      slug: parsed.slug,
      updatedById: actor.user.id,
      ...(old?.status === "archived" ? { status: "draft" as const } : {}),
    };
    let id: string;
    if (!old) {
      const data = { ...common, createdById: actor.user.id, version: 1 };
      const row =
        parsed.kind === "author"
          ? await transaction.author.create({
              data: {
                ...data,
                bio: parsed.description,
                portraitMediaId: parsed.imageMediaId,
              },
            })
          : parsed.kind === "category"
            ? await transaction.category.create({
                data: {
                  ...data,
                  type: parsed.type!,
                  description: parsed.description,
                  parentId: parsed.parentId,
                  imageMediaId: parsed.imageMediaId,
                  sortOrder: parsed.sortOrder,
                },
              })
            : await transaction.tag.create({ data });
      id = row.id;
    } else {
      id = old.id;
      const where = { id, version: parsed.version };
      const data = { ...common, version: { increment: 1 } };
      const changed =
        parsed.kind === "author"
          ? await transaction.author.updateMany({
              where,
              data: {
                ...data,
                bio: parsed.description,
                portraitMediaId: parsed.imageMediaId,
              },
            })
          : parsed.kind === "category"
            ? await transaction.category.updateMany({
                where,
                data: {
                  ...data,
                  type: parsed.type!,
                  description: parsed.description,
                  parentId: parsed.parentId,
                  imageMediaId: parsed.imageMediaId,
                  sortOrder: parsed.sortOrder,
                },
              })
            : await transaction.tag.updateMany({ where, data });
      if (changed.count !== 1) throw new EditConflictError();
    }
    const draft = taxonomySnapshotSchema
      .strip()
      .parse({ ...parsed, id, schema: 1 });
    const mediaIds = await checkTaxonomyMedia(transaction, draft);
    const savedMedia = await transaction.mediaAsset.findMany({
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
    draft.media = savedMedia.map(({ id: mediaAssetId, ...details }) => ({
      mediaAssetId,
      ...details,
    }));
    await checkCategoryParent(transaction, draft, false);
    await recordTaxonomyRevision(
      transaction,
      actor.user.id,
      draft,
      parsed.version + 1,
      false,
    );
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "taxonomy.write",
      entity: parsed.kind,
      entityId: id,
      after: {
        version: parsed.version + 1,
        changedFields: [
          "name",
          "slug",
          "description",
          "imageMediaId",
          "parentId",
        ],
      },
    });
    return { id, version: parsed.version + 1 };
  });
}

export async function setTaxonomyPublication(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(taxonomyPublicationSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "taxonomy.publish",
    );
    const old = await currentTaxonomy(transaction, parsed.kind, parsed.id);
    if (old.version !== parsed.version) throw new EditConflictError();
    let publication: { id: string } | null = null;
    let slug: string | null = null;
    if (parsed.operation === "publish") {
      const draft = parseCatalogInput(
        taxonomySnapshotSchema,
        old.snapshots[0]?.data,
      );
      if (!draft.slug)
        throw new CatalogError("Add a URL slug before publishing.");
      slug = draft.slug;
      await checkCategoryParent(transaction, draft, true);
      publication = await recordTaxonomyRevision(
        transaction,
        actor.user.id,
        draft,
        parsed.version + 1,
        true,
      );
    }
    const data = {
      status:
        parsed.operation === "publish"
          ? ("published" as const)
          : ("archived" as const),
      version: { increment: 1 },
      updatedById: actor.user.id,
      ...(publication
        ? {
            publishedSnapshotId: publication.id,
            publishedSlug: slug,
            publishedAt: new Date(),
          }
        : {}),
    };
    const where = { id: parsed.id, version: parsed.version };
    const changed =
      parsed.kind === "author"
        ? await transaction.author.updateMany({ where, data })
        : parsed.kind === "category"
          ? await transaction.category.updateMany({ where, data })
          : await transaction.tag.updateMany({ where, data });
    if (changed.count !== 1) throw new EditConflictError();
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "taxonomy.publish",
      entity: parsed.kind,
      entityId: parsed.id,
      before: { status: old.status, version: old.version },
      after: {
        status: data.status,
        version: parsed.version + 1,
        ...(publication ? { publicationId: publication.id } : {}),
      },
    });
    return { id: parsed.id, version: parsed.version + 1 };
  });
}

export async function listTaxonomyDrafts(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "taxonomy.read");
    const include = {
      snapshots: { orderBy: { revision: "desc" as const }, take: 1 },
    };
    const [authors, categories, tags] = await Promise.all([
      transaction.author.findMany({ include, orderBy: { name: "asc" } }),
      transaction.category.findMany({
        include,
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      transaction.tag.findMany({ include, orderBy: { name: "asc" } }),
    ]);
    return {
      authors: authors.map((row) => ({
        id: row.id,
        name: row.name,
        status: row.status,
        version: row.version,
        draft: row.snapshots[0]
          ? parseCatalogInput(taxonomySnapshotSchema, row.snapshots[0].data)
          : null,
      })),
      categories: categories.map((row) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        status: row.status,
        version: row.version,
        draft: row.snapshots[0]
          ? parseCatalogInput(taxonomySnapshotSchema, row.snapshots[0].data)
          : null,
      })),
      tags: tags.map((row) => ({
        id: row.id,
        name: row.name,
        status: row.status,
        version: row.version,
        draft: row.snapshots[0]
          ? parseCatalogInput(taxonomySnapshotSchema, row.snapshots[0].data)
          : null,
      })),
    };
  });
}
