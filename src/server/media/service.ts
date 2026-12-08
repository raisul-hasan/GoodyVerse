import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import { CatalogError, parseCatalogInput } from "../catalog/schemas";
import { processImage } from "./image-processing";
import { mediaMetadataSchema, validateObjectKey } from "./schemas";
import { LocalTestStorage } from "./providers/local-test-storage";
import { SupabaseStorage } from "./providers/supabase-storage";
import type { StorageProvider } from "./providers/storage-provider";

type MediaServices = {
  database?: DatabaseClient;
  storage?: StorageProvider;
  allocatedAssetId?: string;
};
export function getStorageProvider(): StorageProvider {
  return process.env.TEST_STORAGE_MODE === "fake"
    ? new LocalTestStorage()
    : new SupabaseStorage();
}
const mediaSelect = {
  id: true,
  alt: true,
  caption: true,
  width: true,
  height: true,
  focalX: true,
  focalY: true,
  status: true,
  createdAt: true,
} as const;
export type MediaItem = Prisma.MediaAssetGetPayload<{
  select: typeof mediaSelect;
}>;
const mediaUpdateSchema = z.strictObject({
  id: z.uuid(),
  ...mediaMetadataSchema.shape,
});
const renditionSchema = z.strictObject({
  name: z.enum(["source", "360", "720", "1200"]),
  key: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z.number().int().positive(),
});
export const mediaRequestSchema = z.strictObject({
  id: z.uuid(),
  rendition: z.enum(["source", "360", "720", "1200"]).default("720"),
  preview: z.boolean().default(false),
});

export async function uploadMedia(
  sessionId: string,
  input: { metadata: unknown; bytes: Uint8Array; declaredType: string },
  services: MediaServices = {},
) {
  const database = services.database ?? getDatabase();
  const metadata = parseCatalogInput(mediaMetadataSchema, input.metadata);
  await database.$transaction((transaction) =>
    assertTransactionAdmin(transaction, sessionId, "media.upload"),
  );
  const processed = await processImage(input.bytes, input.declaredType);
  const id = services.allocatedAssetId
    ? z.uuid().parse(services.allocatedAssetId)
    : randomUUID();
  const source = processed[0];
  const renditions = processed.map((image) => ({
    name: image.name,
    key: "assets/" + id + "/" + image.name + ".webp",
    width: image.width,
    height: image.height,
    bytes: image.bytes.byteLength,
  }));
  await database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "media.upload",
    );
    await transaction.mediaAsset.create({
      data: {
        id,
        ...metadata,
        bucket: "goody-verse-media",
        objectKey: renditions[0].key,
        contentType: "image/webp",
        bytes: source.bytes.byteLength,
        width: source.width,
        height: source.height,
        renditions,
        status: "pending",
        uploadedById: actor.user.id,
      },
    });
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "media.upload",
      entity: "media_asset",
      entityId: id,
      after: { status: "pending" },
    });
  });
  try {
    const storage = services.storage ?? getStorageProvider();
    for (const [index, image] of processed.entries())
      await storage.upload(renditions[index].key, image.bytes, "image/webp");
    return await database.$transaction(async (transaction) => {
      const actor = await assertTransactionAdmin(
        transaction,
        sessionId,
        "media.upload",
      );
      const changed = await transaction.mediaAsset.updateMany({
        where: { id, status: "pending" },
        data: { status: "ready" },
      });
      if (changed.count !== 1)
        throw new CatalogError("This upload could not be finalized.");
      await appendAudit(transaction, {
        actorId: actor.user.id,
        action: "media.upload",
        entity: "media_asset",
        entityId: id,
        after: { status: "ready" },
      });
      return transaction.mediaAsset.findUniqueOrThrow({
        where: { id },
        select: mediaSelect,
      });
    });
  } catch {
    // No compensating delete: partial private objects remain unavailable for publication.
    try {
      await database.$transaction(async (transaction) => {
        const actor = await assertTransactionAdmin(
          transaction,
          sessionId,
          "media.upload",
        );
        const changed = await transaction.mediaAsset.updateMany({
          where: { id, status: "pending" },
          data: { status: "failed" },
        });
        if (changed.count)
          await appendAudit(transaction, {
            actorId: actor.user.id,
            action: "media.upload",
            entity: "media_asset",
            entityId: id,
            after: { status: "failed" },
          });
      });
    } catch {
      /* Expired authorization leaves the asset pending and private. */
    }
    throw new CatalogError(
      "This image could not be stored. Please try a new upload; no incomplete image is public.",
    );
  }
}

export async function listMedia(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "media.read");
    return transaction.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: mediaSelect,
    });
  });
}

export async function getPreviewMediaMetadata(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const ids = [
    ...new Set(parseCatalogInput(z.array(z.uuid()).max(130), input)),
  ];
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "media.read");
    return transaction.mediaAsset.findMany({
      where: { id: { in: ids }, status: "ready" },
      select: mediaSelect,
    });
  });
}
export async function updateMedia(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const { id, ...metadata } = parseCatalogInput(mediaUpdateSchema, input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "media.update",
    );
    const asset = await transaction.mediaAsset.findFirst({
      where: { id, status: "ready" },
      select: { id: true },
    });
    if (!asset) throw new CatalogError("Choose a ready image to edit.");
    const saved = await transaction.mediaAsset.update({
      where: { id },
      data: metadata,
      select: mediaSelect,
    });
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "media.update",
      entity: "media_asset",
      entityId: id,
      after: { changedFields: ["alt", "caption", "focalX", "focalY"] },
    });
    return saved;
  });
}
export async function archiveMedia(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const id = parseCatalogInput(z.uuid(), input);
  return database.$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "media.archive",
    );
    const asset = await transaction.mediaAsset.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: {
            usages: true,
            productImages: true,
            authorPortraits: true,
            categoryImages: true,
            collectionImages: true,
            bannerImages: true,
          },
        },
      },
    });
    if (!asset) throw new CatalogError("This image could not be found.");
    if (Object.values(asset._count).some((count) => count > 0))
      throw new CatalogError(
        "This image is referenced by content or its history. Keep it available.",
      );
    await transaction.mediaAsset.update({
      where: { id },
      data: { status: "archived" },
    });
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "media.archive",
      entity: "media_asset",
      entityId: id,
      after: { status: "archived" },
    });
    return { id };
  });
}

async function hasLiveUsage(transaction: Prisma.TransactionClient, id: string) {
  const visible = {
    status: "published" as const,
    publishedAt: { lte: new Date() },
  };
  return !!(await transaction.mediaUsage.findFirst({
    where: {
      mediaAssetId: id,
      usageRole: "published",
      snapshot: {
        OR: [
          { publishedProduct: { is: visible } },
          { publishedAuthor: { is: visible } },
          { publishedCategory: { is: visible } },
          { publishedCollection: { is: visible } },
          { publishedHomepageSection: { is: visible } },
          { publishedBanner: { is: visible } },
          { publishedPage: { is: visible } },
          { publishedNavigationMenu: { is: visible } },
          { publishedSetting: { is: visible } },
        ],
      },
    },
    select: { id: true },
  }));
}
export async function readMediaBytes(
  input: unknown,
  sessionId: string | null,
  services: MediaServices = {},
) {
  const parsed = parseCatalogInput(mediaRequestSchema, input);
  const database = services.database ?? getDatabase();
  const authorize = () =>
    database.$transaction(async (transaction) => {
      if (parsed.preview) {
        if (!sessionId)
          throw new CatalogError("This private image is unavailable.");
        await assertTransactionAdmin(transaction, sessionId, "media.read");
      } else if (!(await hasLiveUsage(transaction, parsed.id)))
        throw new CatalogError("This image is unavailable.");
      const asset = await transaction.mediaAsset.findFirst({
        where: { id: parsed.id, status: "ready" },
        select: { id: true, objectKey: true, renditions: true },
      });
      if (!asset) throw new CatalogError("This image is unavailable.");
      return asset;
    });
  const asset = await authorize();
  const renditions = z.array(renditionSchema).parse(asset.renditions);
  const rendition = renditions.find((image) => image.name === parsed.rendition);
  if (
    !rendition ||
    rendition.key !== "assets/" + asset.id + "/" + parsed.rendition + ".webp"
  )
    throw new CatalogError("This image is unavailable.");
  validateObjectKey(rendition.key);
  const bytes = await (services.storage ?? getStorageProvider()).download(
    rendition.key,
  );
  if (bytes.byteLength !== rendition.bytes)
    throw new CatalogError("This image is unavailable.");
  await authorize();
  return bytes;
}
