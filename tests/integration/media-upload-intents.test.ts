import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { database, createAssuredFixture, migrationConnection } from "./setup";
import {
  prepareUpload,
  completeUpload,
  cleanupExpiredUploads,
} from "../../src/server/media/upload-intents";
import { LocalTestStorage } from "../../src/server/media/providers/local-test-storage";
import { LocalStagingStorage } from "../../src/server/media/providers/local-staging-storage";
import type { StagingStorage } from "../../src/server/media/providers/staging-storage";
async function fixture() {
  const actor = await createAssuredFixture();
  const bytes = await sharp({
    create: { width: 40, height: 50, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const removed: string[] = [];
  const staging: StagingStorage = {
    prepare: async () => ({ url: "https://fixture.invalid/private" }),
    download: async () => new Uint8Array(bytes),
    removeExpired: async (key) => {
      removed.push(key);
    },
  };
  const services = { database, staging, storage: new LocalTestStorage() };
  const input = {
    requestKey: randomUUID(),
    metadata: { alt: "Technical test cover" },
    declaredType: "image/png",
    declaredBytes: bytes.length,
  };
  return { actor, bytes, removed, staging, services, input };
}
describe("owned upload intent transactions", () => {
  it("keeps partial processed writes private and never blindly retries their stable object identity", async () => {
    const f = await fixture();
    let writes = 0;
    const services = {
      ...f.services,
      storage: {
        upload: async () => {
          writes++;
          throw new Error("Simulated uncertain provider outcome");
        },
        download: async () => new Uint8Array(),
      },
    };
    const prepared = await prepareUpload(f.actor.session.id, f.input, services);
    await expect(
      completeUpload(f.actor.session.id, { id: prepared.id }, services),
    ).rejects.toThrow();
    await expect(
      completeUpload(f.actor.session.id, { id: prepared.id }, services),
    ).rejects.toThrow();
    expect(writes).toBe(1);
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: f.actor.actor.id, status: "ready" },
      }),
    ).toBe(0);
    expect(
      await database.auditLog.count({
        where: { actorId: f.actor.actor.id, action: "media.upload.failed" },
      }),
    ).toBe(1);
  });
  it("deletes only a new owned expired local quarantine fixture and denies its expired capability", async () => {
    const f = await fixture();
    const initial = Date.now() - 3 * 60 * 60_000;
    let clock = initial;
    const previous = process.env.HOST_REQUEST_GUARD_KEY;
    process.env.HOST_REQUEST_GUARD_KEY = Buffer.alloc(32, 19).toString(
      "base64",
    );
    try {
      const staging = new LocalStagingStorage(() => clock),
        services = { ...f.services, staging, now: () => new Date(clock) };
      const prepared = await prepareUpload(
          f.actor.session.id,
          f.input,
          services,
        ),
        url = new URL(prepared.url),
        key = url.searchParams.get("key")!,
        proof = new Headers();
      for (const name of ["time", "nonce", "proof"])
        proof.set(
          "x-goody-guard-" + name,
          url.searchParams.get("x-goody-guard-" + name)!,
        );
      await staging.put(key, f.bytes, proof);
      expect(await staging.download(key)).toEqual(new Uint8Array(f.bytes));
      clock = initial + 125 * 60_000;
      await cleanupExpiredUploads(services);
      expect((await staging.download(key)).byteLength).toBe(f.bytes.length);
      clock = initial + 127 * 60_000;
      await cleanupExpiredUploads(services);
      await expect(staging.download(key)).rejects.toThrow();
      await expect(staging.put(key, f.bytes, proof)).rejects.toThrow(
        "Private test upload denied",
      );
      expect(
        (
          await database.mediaUploadIntent.findUniqueOrThrow({
            where: { id: prepared.id },
          })
        ).state,
      ).toBe("cleaned");
    } finally {
      if (previous === undefined) delete process.env.HOST_REQUEST_GUARD_KEY;
      else process.env.HOST_REQUEST_GUARD_KEY = previous;
    }
  });
  it("preserves immutable ownership, idempotency and exactly one asset under completion races", async () => {
    const f = await fixture(),
      id = f.actor.session.id;
    const a = await prepareUpload(id, f.input, f.services),
      b = await prepareUpload(id, f.input, f.services);
    expect(a.id).toBe(b.id);
    const another = await createAssuredFixture();
    await expect(
      completeUpload(another.session.id, { id: a.id }, f.services),
    ).rejects.toThrow();
    await expect(
      prepareUpload(another.session.id, f.input, f.services),
    ).rejects.toThrow();
    const completions = await Promise.allSettled([
      completeUpload(id, { id: a.id }, f.services),
      completeUpload(id, { id: a.id }, f.services),
    ]);
    expect(completions.some((x) => x.status === "fulfilled")).toBe(true);
    const finished = await completeUpload(id, { id: a.id }, f.services);
    expect(finished.status).toBe("ready");
    expect(
      await database.mediaAsset.count({ where: { id: finished.id } }),
    ).toBe(1);
    expect(
      await database.mediaUploadIntent.findUniqueOrThrow({
        where: { id: a.id },
      }),
    ).toMatchObject({
      state: "completed",
      mediaAssetId: finished.id,
      userId: f.actor.actor.id,
    });
  });
  it("serializes the maximum three outstanding intents across concurrent requests", async () => {
    const f = await fixture();
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        prepareUpload(
          f.actor.session.id,
          { ...f.input, requestKey: randomUUID() },
          f.services,
        ),
      ),
    );
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(3);
    expect(
      await database.mediaUploadIntent.count({
        where: { userId: f.actor.actor.id },
      }),
    ).toBe(3);
  });
  it("denies expired, changed, revoked and non-admin completion", async () => {
    const f = await fixture(),
      a = await prepareUpload(f.actor.session.id, f.input, f.services);
    await expect(
      prepareUpload(
        f.actor.session.id,
        { ...f.input, declaredBytes: 1 },
        f.services,
      ),
    ).rejects.toThrow();
    await expect(
      completeUpload(
        f.actor.session.id,
        { id: a.id },
        { ...f.services, now: () => new Date(Date.now() + 16 * 60_000) },
      ),
    ).rejects.toThrow();
    await database.user.update({
      where: { id: f.actor.actor.id },
      data: { role: "staff" },
    });
    await expect(
      completeUpload(f.actor.session.id, { id: a.id }, f.services),
    ).rejects.toThrow();
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: f.actor.actor.id },
      }),
    ).toBe(0);
  });
  it("retains failed byte validation privately without retrying processed writes", async () => {
    const f = await fixture(),
      a = await prepareUpload(
        f.actor.session.id,
        { ...f.input, declaredBytes: 1 },
        f.services,
      );
    await expect(
      completeUpload(f.actor.session.id, { id: a.id }, f.services),
    ).rejects.toThrow();
    expect(
      (
        await database.mediaUploadIntent.findUniqueOrThrow({
          where: { id: a.id },
        })
      ).state,
    ).toBe("failed");
    await expect(
      completeUpload(f.actor.session.id, { id: a.id }, f.services),
    ).rejects.toThrow();
  });
  it("waits for provider expiry plus grace and cannot delete intent history", async () => {
    const f = await fixture(),
      created = new Date(Date.now() - 3 * 60 * 60_000);
    const a = await prepareUpload(f.actor.session.id, f.input, {
      ...f.services,
      now: () => created,
    });
    await cleanupExpiredUploads({
      ...f.services,
      now: () => new Date(created.getTime() + 125 * 60_000),
    });
    expect(f.removed).toHaveLength(0);
    await cleanupExpiredUploads(f.services);
    expect(f.removed).toContain(
      (
        await database.mediaUploadIntent.findUniqueOrThrow({
          where: { id: a.id },
        })
      ).objectKey,
    );
    const role = await migrationConnection.query(
      "SELECT has_table_privilege('goody_verse_runtime','goody_verse.media_upload_intents','DELETE') AS allowed",
    );
    expect(role.rows[0].allowed).toBe(false);
  });
});
