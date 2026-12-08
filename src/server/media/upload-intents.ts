import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { CatalogError, parseCatalogInput } from "../catalog/schemas";
import {
  imageContentType,
  maxImageInputBytes,
  mediaMetadataSchema,
} from "./schemas";
import { uploadMedia, getStorageProvider } from "./service";
import {
  SupabaseStagingStorage,
  type StagingStorage,
} from "./providers/staging-storage";
import { LocalStagingStorage } from "./providers/local-staging-storage";
import type { StorageProvider } from "./providers/storage-provider";

export const prepareUploadSchema = z.strictObject({
  requestKey: z.uuid(),
  metadata: mediaMetadataSchema,
  declaredType: imageContentType,
  declaredBytes: z.number().int().positive().max(maxImageInputBytes),
});
export const completeUploadSchema = z.strictObject({ id: z.uuid() });
type Services = {
  database?: DatabaseClient;
  staging?: StagingStorage;
  storage?: StorageProvider;
  now?: () => Date;
};
export function stagingStorage(): StagingStorage {
  return process.env.TEST_STORAGE_MODE === "fake"
    ? new LocalStagingStorage()
    : new SupabaseStagingStorage();
}
const unavailable = () =>
  new CatalogError(
    "This upload is unavailable. Start a new upload from the media library.",
  );
export async function prepareUpload(
  sessionId: string,
  input: unknown,
  services: Services = {},
) {
  const data = parseCatalogInput(prepareUploadSchema, input),
    database = services.database ?? getDatabase();
  const now = services.now?.() ?? new Date();
  const intent = await database.$transaction(async (t) => {
    const actor = await assertTransactionAdmin(t, sessionId, "media.upload");
    // Serialize this administrator's outstanding-intent count, including distinct request keys.
    await t.$queryRaw`SELECT id FROM goody_verse.users WHERE id=${actor.user.id}::uuid FOR UPDATE`;
    let existing = await t.mediaUploadIntent.findUnique({
      where: { requestKey: data.requestKey },
    });
    if (existing) {
      if (
        existing.userId !== actor.user.id ||
        existing.sessionId !== sessionId ||
        existing.state !== "prepared" ||
        existing.expiresAt <= now ||
        existing.declaredBytes !== data.declaredBytes ||
        existing.declaredType !== data.declaredType ||
        JSON.stringify(mediaMetadataSchema.parse(existing.metadata)) !==
          JSON.stringify(data.metadata)
      )
        throw unavailable();
      existing = await t.mediaUploadIntent.update({
        where: { id: existing.id },
        data: {
          providerExpiresAt: new Date(now.getTime() + 121 * 60_000),
          version: { increment: 1 },
        },
      });
      await t.auditLog.create({
        data: {
          actorId: actor.user.id,
          action: "media.upload.prepare-refresh",
          entity: "media_upload_intent",
          entityId: existing.id,
          after: { status: "pending" },
        },
      });
      return existing;
    }
    if (
      (await t.mediaUploadIntent.count({
        where: {
          userId: actor.user.id,
          state: { in: ["prepared", "processing"] },
          expiresAt: { gt: now },
        },
      })) >= 3
    )
      throw new CatalogError(
        "Finish an existing upload or wait 15 minutes before starting another.",
      );
    const id = randomUUID();
    const created = await t.mediaUploadIntent.create({
      data: {
        id,
        userId: actor.user.id,
        sessionId,
        requestKey: data.requestKey,
        objectKey: `quarantine/${id}/${randomUUID()}`,
        metadata: data.metadata,
        declaredType: data.declaredType,
        declaredBytes: data.declaredBytes,
        allocatedAssetId: randomUUID(),
        createdAt: now,
        expiresAt: new Date(now.getTime() + 15 * 60_000),
        providerExpiresAt: new Date(now.getTime() + 121 * 60_000),
      },
    });
    await t.auditLog.create({
      data: {
        actorId: actor.user.id,
        action: "media.upload.prepare",
        entity: "media_upload_intent",
        entityId: id,
        after: { status: "pending" },
      },
    });
    return created;
  });
  const capability = await (services.staging ?? stagingStorage()).prepare(
    intent.objectKey,
  );
  return {
    id: intent.id,
    url: capability.url,
    expiresAt: intent.expiresAt.toISOString(),
  };
}
export async function completeUpload(
  sessionId: string,
  input: unknown,
  services: Services = {},
) {
  const { id } = parseCatalogInput(completeUploadSchema, input),
    database = services.database ?? getDatabase(),
    now = services.now?.() ?? new Date();
  const claim = await database.$transaction(async (t) => {
    const actor = await assertTransactionAdmin(t, sessionId, "media.upload");
    const intent = await t.mediaUploadIntent.findUnique({ where: { id } });
    if (
      !intent ||
      intent.userId !== actor.user.id ||
      intent.sessionId !== sessionId
    )
      throw unavailable();
    if (["completed", "cleaned"].includes(intent.state) && intent.mediaAssetId)
      return { intent, complete: true };
    if (intent.expiresAt <= now) throw unavailable();
    if (intent.state === "processing") {
      const ready = await t.mediaAsset.findFirst({
        where: {
          id: intent.allocatedAssetId,
          status: "ready",
          uploadedById: actor.user.id,
        },
      });
      if (ready) {
        const updated = await t.mediaUploadIntent.updateMany({
          where: { id, state: "processing", version: intent.version },
          data: {
            state: "completed",
            mediaAssetId: ready.id,
            completedAt: now,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1) throw unavailable();
        await t.auditLog.create({
          data: {
            actorId: actor.user.id,
            action: "media.upload.complete-reconcile",
            entity: "media_upload_intent",
            entityId: id,
            after: { status: "ready" },
          },
        });
        return {
          intent: { ...intent, mediaAssetId: ready.id },
          complete: true,
        };
      }
      throw new CatalogError(
        "This image is being processed. Check the media library before trying again.",
      );
    }
    if (intent.state !== "prepared") throw unavailable();
    const changed = await t.mediaUploadIntent.updateMany({
      where: {
        id,
        state: "prepared",
        version: intent.version,
        expiresAt: { gt: now },
      },
      data: { state: "processing", leaseAt: now, version: { increment: 1 } },
    });
    if (changed.count !== 1) throw unavailable();
    await t.auditLog.create({
      data: {
        actorId: actor.user.id,
        action: "media.upload.claim",
        entity: "media_upload_intent",
        entityId: id,
        after: { status: "pending" },
      },
    });
    return { intent, complete: false };
  });
  if (claim.complete)
    return database.mediaAsset.findFirstOrThrow({
      where: { id: claim.intent.mediaAssetId!, status: "ready" },
      select: {
        id: true,
        alt: true,
        caption: true,
        width: true,
        height: true,
        focalX: true,
        focalY: true,
        status: true,
        createdAt: true,
      },
    });
  try {
    const bytes = await (services.staging ?? stagingStorage()).download(
      claim.intent.objectKey,
    );
    if (bytes.byteLength !== claim.intent.declaredBytes) throw unavailable();
    const media = await uploadMedia(
      sessionId,
      {
        metadata: claim.intent.metadata,
        bytes,
        declaredType: claim.intent.declaredType,
      },
      {
        database,
        storage: services.storage ?? getStorageProvider(),
        allocatedAssetId: claim.intent.allocatedAssetId,
      },
    );
    await database.$transaction(async (t) => {
      const actor = await assertTransactionAdmin(t, sessionId, "media.upload");
      const changed = await t.mediaUploadIntent.updateMany({
        where: {
          id,
          state: "processing",
          version: claim.intent.version + 1,
          expiresAt: { gt: services.now?.() ?? new Date() },
        },
        data: {
          state: "completed",
          mediaAssetId: media.id,
          completedAt: new Date(),
          version: { increment: 1 },
        },
      });
      if (changed.count !== 1) throw unavailable();
      await t.auditLog.create({
        data: {
          actorId: actor.user.id,
          action: "media.upload.complete",
          entity: "media_upload_intent",
          entityId: id,
          after: { status: "ready" },
        },
      });
    });
    return media;
  } catch {
    // Never retry an uncertain processed-object write or overwrite its stable identity.
    const ready = await database.mediaAsset
      .findFirst({
        where: { id: claim.intent.allocatedAssetId, status: "ready" },
        select: { id: true },
      })
      .catch(() => null);
    if (!ready)
      await database
        .$transaction(async (t) => {
          const actor = await assertTransactionAdmin(
            t,
            sessionId,
            "media.upload",
          );
          const changed = await t.mediaUploadIntent.updateMany({
            where: {
              id,
              state: "processing",
              version: claim.intent.version + 1,
            },
            data: { state: "failed", version: { increment: 1 } },
          });
          if (changed.count)
            await t.auditLog.create({
              data: {
                actorId: actor.user.id,
                action: "media.upload.failed",
                entity: "media_upload_intent",
                entityId: id,
                after: { status: "failed" },
              },
            });
        })
        .catch(() => undefined);
    throw unavailable();
  }
}
/** Machine authority is confined to DB-owned expired raw quarantine keys. No processed deletion API exists. */
export async function cleanupExpiredUploads(services: Services = {}) {
  const database = services.database ?? getDatabase(),
    now = services.now?.() ?? new Date(),
    storage = services.staging ?? stagingStorage();
  const deadline = Date.now() + 15_000;
  const intents = await database.mediaUploadIntent.findMany({
    where: {
      cleanedAt: null,
      providerExpiresAt: { lt: new Date(now.getTime() - 5 * 60_000) },
      expiresAt: { lt: now },
    },
    orderBy: { providerExpiresAt: "asc" },
    take: 5,
  });
  let cleaned = 0;
  for (const candidate of intents) {
    if (Date.now() >= deadline) break;
    await database.$transaction(
      async (t) => {
        const locked = await t.mediaUploadIntent.updateMany({
          where: {
            id: candidate.id,
            version: candidate.version,
            cleanedAt: null,
            providerExpiresAt: { lt: new Date(now.getTime() - 5 * 60_000) },
          },
          data: { version: { increment: 1 } },
        });
        if (locked.count !== 1) return;
        if (
          await t.mediaAsset.count({
            where: { objectKey: candidate.objectKey },
          })
        )
          throw unavailable();
        await storage.removeExpired(candidate.objectKey);
        await t.mediaUploadIntent.update({
          where: { id: candidate.id },
          data: { cleanedAt: now, state: "cleaned" },
        });
        await t.auditLog.create({
          data: {
            actorId: null,
            action: "media.quarantine.cleanup",
            entity: "media_upload_intent",
            entityId: candidate.id,
            after: { status: "cleaned" },
          },
        });
        cleaned++;
      },
      { timeout: 7000 },
    );
  }
  return { cleaned };
}
