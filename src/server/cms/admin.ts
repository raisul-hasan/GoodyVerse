import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import { listMedia, getPreviewMediaMetadata } from "../media/service";
import {
  CatalogError,
  EditConflictError,
  parseCatalogInput,
} from "../catalog/schemas";
import {
  cmsIdentitySchema,
  cmsKindSchema,
  cmsMediaIds,
  cmsSaveSchema,
  cmsSnapshotSchema,
  isEditorialSlug,
  type CmsKind,
  type CmsSnapshot,
  type CmsSaveInput,
} from "./schemas";

export function cmsSource(kind: CmsKind, id: string) {
  switch (kind) {
    case "homepage":
      return { homepageSectionId: id };
    case "page":
      return { pageId: id };
    case "navigation":
      return { navigationMenuId: id };
    case "settings":
      return { settingId: id };
    case "banner":
      return { bannerId: id };
  }
}
export function cmsEntity(kind: CmsKind) {
  switch (kind) {
    case "homepage":
      return "homepage_section" as const;
    case "page":
      return "page" as const;
    case "navigation":
      return "navigation_menu" as const;
    case "settings":
      return "setting" as const;
    case "banner":
      return "banner" as const;
  }
}
export async function currentCms(
  transaction: Prisma.TransactionClient,
  kind: CmsKind,
  id: string,
) {
  const query = {
    where: { id },
    include: { snapshots: { orderBy: { revision: "desc" as const }, take: 1 } },
  };
  const row =
    kind === "homepage"
      ? await transaction.homepageSection.findUnique(query)
      : kind === "page"
        ? await transaction.page.findUnique(query)
        : kind === "navigation"
          ? await transaction.navigationMenu.findUnique(query)
          : kind === "settings"
            ? await transaction.setting.findUnique(query)
            : await transaction.banner.findUnique(query);
  if (!row) throw new CatalogError("This content could not be found.");
  return row;
}
export async function validateCmsReferences(
  transaction: Prisma.TransactionClient,
  draft: CmsSnapshot | CmsSaveInput,
  publishing: boolean,
) {
  const ids = cmsMediaIds(draft);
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
  if (draft.kind === "page" && draft.slug && !isEditorialSlug(draft.slug))
    throw new CatalogError(
      "This URL is reserved for an application page. Choose another slug.",
    );
  if (draft.kind === "homepage") {
    const state = publishing
      ? {
          status: "published" as const,
          publishedAt: { lte: new Date() },
          publishedSnapshotId: { not: null },
        }
      : { status: { not: "archived" as const } };
    const counts = await Promise.all([
      transaction.product.count({
        where: { id: { in: draft.productIds }, ...state },
      }),
      transaction.category.count({
        where: { id: { in: draft.categoryIds }, ...state },
      }),
      transaction.collection.count({
        where: { id: { in: draft.collectionIds }, ...state },
      }),
    ]);
    if (
      counts.some(
        (count, index) =>
          count !==
          [draft.productIds, draft.categoryIds, draft.collectionIds][index]
            .length,
      )
    )
      throw new CatalogError(
        publishing
          ? "Publish every selected product, category and collection first."
          : "Choose current catalog items for this section.",
      );
  }
  return media.map(({ id: mediaAssetId, ...details }) => ({
    mediaAssetId,
    ...details,
  }));
}
export async function recordCmsRevision(
  transaction: Prisma.TransactionClient,
  actorId: string,
  draft: CmsSnapshot,
  revision: number,
  published: boolean,
) {
  const snapshot = await transaction.publicationSnapshot.create({
    data: {
      ...cmsSource(draft.kind, draft.id),
      createdById: actorId,
      revision,
      data: draft,
    },
  });
  await transaction.contentRevision.create({
    data: { snapshotId: snapshot.id, actorId, revisionNumber: revision },
  });
  for (const mediaAssetId of cmsMediaIds(draft))
    await transaction.mediaUsage.create({
      data: {
        snapshotId: snapshot.id,
        mediaAssetId,
        usageRole: published ? "published" : "draft",
      },
    });
  return snapshot;
}
export async function getCmsDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(cmsIdentitySchema, input);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.read" : "cms.read",
    );
    const row = await currentCms(transaction, parsed.kind, parsed.id);
    const draft = parseCatalogInput(cmsSnapshotSchema, row.snapshots[0]?.data);
    if (draft.id !== row.id || draft.kind !== parsed.kind)
      throw new CatalogError(
        "This content revision does not match its record.",
      );
    return {
      id: row.id,
      version: row.version,
      status: row.status,
      draft,
    };
  });
}
export async function getCmsPreview(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(cmsIdentitySchema, input);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.read" : "cms.preview",
    );
    const row = await currentCms(transaction, parsed.kind, parsed.id);
    const draft = parseCatalogInput(cmsSnapshotSchema, row.snapshots[0]?.data);
    if (draft.id !== row.id || draft.kind !== parsed.kind)
      throw new CatalogError(
        "This content revision does not match its record.",
      );
    return {
      id: row.id,
      version: row.version,
      status: row.status,
      draft,
    };
  });
}
export async function saveCmsDraft(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(cmsSaveSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.write" : "cms.write",
    );
    const old = parsed.id
      ? await currentCms(transaction, parsed.kind, parsed.id)
      : null;
    if (
      (!old && parsed.version !== 0) ||
      (old && old.version !== parsed.version)
    )
      throw new EditConflictError();
    if (old && "key" in old && "key" in parsed && old.key !== parsed.key)
      throw new CatalogError(
        "Keep the existing content key. Create another section or menu instead.",
      );
    const media = await validateCmsReferences(transaction, parsed, false);
    const common = {
      updatedById: actor.user.id,
      ...(old?.status === "archived" ? { status: "draft" as const } : {}),
    };
    const identity = old ? { id: old.id } : { id: randomUUID() };
    const id = identity.id;
    const created = { id, ...common, version: 1, createdById: actor.user.id };
    const where = { id, version: parsed.version };
    const updated = { ...common, version: { increment: 1 } };
    let changed = 1;
    switch (parsed.kind) {
      case "homepage": {
        const data = {
          key: parsed.key,
          type: parsed.type,
          content: parsed,
          sortOrder: parsed.sortOrder,
        };
        if (old)
          changed = (
            await transaction.homepageSection.updateMany({
              where,
              data: { ...data, ...updated },
            })
          ).count;
        else
          await transaction.homepageSection.create({
            data: { ...data, ...created },
          });
        break;
      }
      case "page": {
        const data = {
          slug: parsed.slug,
          title: parsed.title,
          body: parsed.body,
          seoTitle: parsed.seoTitle,
          seoDescription: parsed.seoDescription,
        };
        if (old)
          changed = (
            await transaction.page.updateMany({
              where,
              data: { ...data, ...updated },
            })
          ).count;
        else await transaction.page.create({ data: { ...data, ...created } });
        break;
      }
      case "navigation": {
        const data = { key: parsed.key, name: parsed.name };
        if (old)
          changed = (
            await transaction.navigationMenu.updateMany({
              where,
              data: { ...data, ...updated },
            })
          ).count;
        else
          await transaction.navigationMenu.create({
            data: { ...data, ...created },
          });
        break;
      }
      case "settings": {
        const data = { key: parsed.key, value: parsed };
        if (old)
          changed = (
            await transaction.setting.updateMany({
              where,
              data: { ...data, ...updated },
            })
          ).count;
        else
          await transaction.setting.create({ data: { ...data, ...created } });
        break;
      }
      case "banner": {
        const data = {
          placement: parsed.placement,
          title: parsed.title,
          text: parsed.text,
          imageMediaId: parsed.imageMediaId,
          linkUrl: parsed.linkUrl,
        };
        if (old)
          changed = (
            await transaction.banner.updateMany({
              where,
              data: { ...data, ...updated },
            })
          ).count;
        else await transaction.banner.create({ data: { ...data, ...created } });
      }
    }
    if (changed !== 1) throw new EditConflictError();
    let values = parsed;
    if (parsed.kind === "navigation") {
      const ids = new Set(
        parsed.items.flatMap((item) => (item.id ? [item.id] : [])),
      );
      if (ids.size !== parsed.items.filter((item) => item.id).length)
        throw new CatalogError("Each menu item must have its own identity.");
      const stored = await transaction.navigationItem.findMany({
        where: { id: { in: [...ids] }, menuId: id },
        select: { id: true },
      });
      if (stored.length !== ids.size)
        throw new CatalogError("A menu item belongs to a different menu.");
      const items = parsed.items.map((item) => ({
        ...item,
        id: item.id ?? randomUUID(),
      }));
      const byId = new Map(items.map((item) => [item.id, item]));
      for (const item of items) {
        const seen = new Set([item.id]);
        let parent = item.parentId;
        while (parent) {
          if (seen.has(parent) || !byId.has(parent))
            throw new CatalogError(
              "Choose a parent in this menu without creating a cycle.",
            );
          seen.add(parent);
          parent = byId.get(parent)!.parentId;
        }
      }
      await transaction.navigationItem.updateMany({
        where: { menuId: id },
        data: { isActive: false },
      });
      // Insert all identities first so references can point to a later item. History is never deleted.
      for (const [sortOrder, item] of items.entries())
        await transaction.navigationItem.upsert({
          where: { id: item.id },
          create: {
            id: item.id,
            menuId: id,
            label: item.label,
            url: item.href,
            sortOrder,
            isActive: item.isActive,
          },
          update: {
            label: item.label,
            url: item.href,
            sortOrder,
            isActive: item.isActive,
            parentId: null,
          },
        });
      for (const item of items)
        if (item.parentId)
          await transaction.navigationItem.update({
            where: { id: item.id },
            data: { parentId: item.parentId },
          });
      values = { ...parsed, items };
    }
    const draft = parseCatalogInput(cmsSnapshotSchema, {
      ...Object.fromEntries(
        Object.entries(values).filter(([key]) => key !== "version"),
      ),
      id,
      schema: 1,
      media,
    });
    await recordCmsRevision(
      transaction,
      actor.user.id,
      draft,
      parsed.version + 1,
      false,
    );
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: parsed.kind === "settings" ? "settings.write" : "cms.write",
      entity: cmsEntity(parsed.kind),
      entityId: id,
      after: { version: parsed.version + 1, changedFields: ["content"] },
    });
    return { id, kind: parsed.kind, version: parsed.version + 1 };
  });
}
export async function listCmsDrafts(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(
    z.strictObject({
      kind: cmsKindSchema,
      search: z.string().trim().max(200).default(""),
    }),
    input,
  );
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.read" : "cms.read",
    );
    const include = {
      snapshots: { orderBy: { revision: "desc" as const }, take: 1 },
    };
    const options = {
      include,
      take: 100,
      orderBy: [{ updatedAt: "desc" as const }, { id: "asc" as const }],
    };
    const contains = { contains: parsed.search, mode: "insensitive" as const };
    const rows =
      parsed.kind === "homepage"
        ? await transaction.homepageSection.findMany({
            ...options,
            where: { key: contains },
          })
        : parsed.kind === "page"
          ? await transaction.page.findMany({
              ...options,
              where: { title: contains },
            })
          : parsed.kind === "navigation"
            ? await transaction.navigationMenu.findMany({
                ...options,
                where: { name: contains },
              })
            : parsed.kind === "settings"
              ? await transaction.setting.findMany({
                  ...options,
                  where: { key: contains },
                })
              : await transaction.banner.findMany({
                  ...options,
                  where: { title: contains },
                });
    return rows.map((row) => {
      const draft = parseCatalogInput(
        cmsSnapshotSchema,
        row.snapshots[0]?.data,
      );
      if (draft.id !== row.id || draft.kind !== parsed.kind)
        throw new CatalogError(
          "This content revision does not match its record.",
        );
      return { id: row.id, version: row.version, status: row.status, draft };
    });
  });
}

export async function getCmsReferenceChoices(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(
    z.strictObject({
      resource: z.enum(["product", "category", "collection"]),
      search: z.string().trim().max(200).default(""),
      ids: z.array(z.uuid()).max(50).default([]),
    }),
    input,
  );
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "cms.read");
    await assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.resource === "product"
        ? "catalog.read"
        : parsed.resource === "category"
          ? "taxonomy.read"
          : "collection.read",
    );
    const matches = { contains: parsed.search, mode: "insensitive" as const };
    const base = parsed.ids.length ? { id: { in: parsed.ids } } : {};
    const state = { status: { not: "archived" as const } };
    if (parsed.resource === "product") {
      const rows = await transaction.product.findMany({
        where: {
          ...base,
          ...state,
          ...(parsed.ids.length ? {} : { title: matches }),
        },
        select: { id: true, title: true, status: true },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: 100,
      });
      return rows.map(({ title: label, ...row }) => ({ ...row, label }));
    }
    const query = {
      where: {
        ...base,
        ...state,
        ...(parsed.ids.length ? {} : { name: matches }),
      },
      select: { id: true, name: true, status: true },
      orderBy: [{ updatedAt: "desc" as const }, { id: "asc" as const }],
      take: 100,
    };
    const rows =
      parsed.resource === "category"
        ? await transaction.category.findMany(query)
        : await transaction.collection.findMany(query);
    return rows.map(({ name: label, ...row }) => ({ ...row, label }));
  });
}

export async function getCmsEditorData(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(
    z.strictObject({ kind: cmsKindSchema, id: z.uuid().optional() }),
    input,
  );
  await database.$transaction((transaction) =>
    assertTransactionAdmin(
      transaction,
      sessionId,
      parsed.kind === "settings" ? "settings.read" : "cms.read",
    ),
  );
  const needsMedia = parsed.kind !== "navigation" && parsed.kind !== "settings";
  const [initial, recent] = await Promise.all([
    parsed.id ? getCmsDraft(sessionId, parsed, database) : null,
    needsMedia ? listMedia(sessionId, database) : [],
  ]);
  const selected = initial
    ? await getPreviewMediaMetadata(
        sessionId,
        initial.draft.media.map((item) => item.mediaAssetId),
        database,
      )
    : [];
  const homepage = initial?.draft.kind === "homepage" ? initial.draft : null;
  const [product, category, collection] = homepage
    ? await Promise.all([
        homepage.productIds.length
          ? getCmsReferenceChoices(
              sessionId,
              { resource: "product", ids: homepage.productIds },
              database,
            )
          : [],
        homepage.categoryIds.length
          ? getCmsReferenceChoices(
              sessionId,
              { resource: "category", ids: homepage.categoryIds },
              database,
            )
          : [],
        homepage.collectionIds.length
          ? getCmsReferenceChoices(
              sessionId,
              { resource: "collection", ids: homepage.collectionIds },
              database,
            )
          : [],
      ])
    : [[], [], []];
  return {
    initial,
    media: [
      ...recent,
      ...selected.filter(
        (item) => !recent.some((current) => current.id === item.id),
      ),
    ],
    references: { product, category, collection },
  };
}
