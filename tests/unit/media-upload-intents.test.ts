import { randomUUID } from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";
import { prepareUploadSchema } from "../../src/server/media/upload-intents";
import {
  validateQuarantineKey,
  SupabaseStagingStorage,
} from "../../src/server/media/providers/staging-storage";
vi.mock("../../src/server/config/deployment", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/server/config/deployment")>();
  const { catalogFixtureTarget } =
    await import("../helpers/catalog-deployment");
  return { ...actual, hostedDeployment: () => catalogFixtureTarget };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe("private staged upload input boundary", () => {
  it("normalizes the official Storage-relative signed path to the exact private upload prefix", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_fixture_only");
    const key = `quarantine/${randomUUID()}/${randomUUID()}`;
    const fetcher = vi.fn(async () =>
      Response.json({
        url: `/object/upload/sign/goody-verse-quarantine/${key}?token=technical-fixture`,
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    const result = await new SupabaseStagingStorage().prepare(key);
    const url = new URL(result.url);
    expect(url.origin).toBe("https://abcdefghijklmnopqrst.supabase.co");
    expect(url.pathname).toBe(
      `/storage/v1/object/upload/sign/goody-verse-quarantine/${key}`,
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects changed buckets, foreign hosts, extra parameters and duplicate capabilities", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_fixture_only");
    const key = `quarantine/${randomUUID()}/${randomUUID()}`;
    for (const url of [
      "https://untrusted.invalid/object/upload/sign/x",
      `/object/upload/sign/goody-verse-media/${key}?token=x`,
      `/object/upload/sign/goody-verse-quarantine/${key}?token=x&token=y`,
      `/object/upload/sign/goody-verse-quarantine/${key}?token=x&upsert=true`,
    ]) {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ url })),
      );
      await expect(new SupabaseStagingStorage().prepare(key)).rejects.toThrow(
        "could not be prepared",
      );
    }
  });
  const valid = {
    requestKey: randomUUID(),
    metadata: { alt: "Book cover" },
    declaredType: "image/jpeg",
    declaredBytes: 10_000_000,
  };
  it("retains the exact approved 10 MB input boundary", () => {
    expect(prepareUploadSchema.safeParse(valid).success).toBe(true);
    for (const declaredBytes of [0, -1, 1.5, 10_000_001])
      expect(
        prepareUploadSchema.safeParse({ ...valid, declaredBytes }).success,
      ).toBe(false);
  });
  it("rejects client-selected object, owner and asset identities", () => {
    for (const key of [
      "objectKey",
      "userId",
      "sessionId",
      "allocatedAssetId",
      "bucket",
    ])
      expect(
        prepareUploadSchema.safeParse({ ...valid, [key]: randomUUID() })
          .success,
      ).toBe(false);
    expect(
      prepareUploadSchema.safeParse({ ...valid, declaredType: "image/svg+xml" })
        .success,
    ).toBe(false);
  });
  it("limits cleanup authority to exact random quarantine keys", () => {
    expect(() =>
      validateQuarantineKey(`quarantine/${randomUUID()}/${randomUUID()}`),
    ).not.toThrow();
    for (const key of [
      "assets/abc/source.webp",
      "quarantine/../source",
      "quarantine/*",
      "/quarantine/a/b",
      "quarantine/a/b?token=secret",
    ])
      expect(() => validateQuarantineKey(key)).toThrow();
  });
});
