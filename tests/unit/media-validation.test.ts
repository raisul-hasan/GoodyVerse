import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { processImage } from "../../src/server/media/image-processing";
import {
  maxImageInputBytes,
  mediaMetadataSchema,
  validateObjectKey,
} from "../../src/server/media/schemas";
import { LocalTestStorage } from "../../src/server/media/providers/local-test-storage";
import { SupabaseStorage } from "../../src/server/media/providers/supabase-storage";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("private image validation and normalization", () => {
  it("requires meaningful alt text and bounded integer focal points", () => {
    expect(mediaMetadataSchema.safeParse({ alt: "  " }).success).toBe(false);
    expect(
      mediaMetadataSchema.safeParse({ alt: "Book cover", focalX: 101 }).success,
    ).toBe(false);
    expect(
      mediaMetadataSchema.safeParse({ alt: "Book cover", focalY: 12.5 })
        .success,
    ).toBe(false);
    expect(mediaMetadataSchema.parse({ alt: "  Book cover  " }).alt).toBe(
      "Book cover",
    );
  });
  it.each([
    "../private",
    "assets/../../secret",
    "https://external.example/image.webp",
    `assets/${randomUUID()}/source.svg`,
  ])("rejects unsafe storage identifiers", (key) => {
    expect(() => validateObjectKey(key)).toThrow();
  });
  it("rejects active content, mismatched declarations, corrupt data and oversized inputs", async () => {
    await expect(
      processImage(
        Buffer.from("<svg><script>active</script></svg>"),
        "image/svg+xml",
      ),
    ).rejects.toThrow();
    await expect(
      processImage(Buffer.from("<html>active</html>"), "image/jpeg"),
    ).rejects.toThrow();
    await expect(
      processImage(Buffer.from([0xff, 0xd8, 0xff]), "image/jpeg"),
    ).rejects.toThrow();
    await expect(
      processImage(new Uint8Array(maxImageInputBytes + 1), "image/png"),
    ).rejects.toThrow("10 MB");
  });
  it("strips metadata and produces bounded WebP source/responsive objects without enlargement", async () => {
    const input = await sharp({
      create: { width: 100, height: 150, channels: 3, background: "white" },
    })
      .withMetadata({ exif: { IFD0: { Artist: "Private fixture metadata" } } })
      .jpeg()
      .toBuffer();
    const outputs = await processImage(input, "image/jpeg");
    expect(outputs.map((output) => output.name)).toEqual([
      "source",
      "360",
      "720",
      "1200",
    ]);
    for (const output of outputs) {
      const metadata = await sharp(output.bytes).metadata();
      expect(metadata.format).toBe("webp");
      expect(metadata.exif).toBeUndefined();
      expect(output.width).toBe(100);
      expect(output.height).toBe(150);
      expect(output.bytes.byteLength).toBeLessThanOrEqual(6_000_000);
    }
  });
  it("rejects animated WebP and images beyond the decoded-pixel limit", async () => {
    const header = Buffer.from([
      71, 73, 70, 56, 57, 97, 1, 0, 1, 0, 128, 0, 0, 0, 0, 0, 255, 255, 255,
    ]);
    const frame = Buffer.from([44, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 68, 1, 0]);
    const secondFrame = Buffer.from(frame);
    secondFrame[12] = 76;
    const delay = Buffer.from([33, 249, 4, 0, 10, 0, 0, 0]);
    const gif = Buffer.concat([
      header,
      delay,
      frame,
      delay,
      secondFrame,
      Buffer.from([59]),
    ]);
    const animated = await sharp(gif, { animated: true })
      .webp({ loop: 0, delay: [100, 100] })
      .toBuffer();
    expect((await sharp(animated).metadata()).pages).toBe(2);
    await expect(processImage(animated, "image/webp")).rejects.toThrow(
      "non-animated",
    );
    const huge = await sharp({
      create: { width: 6400, height: 6400, channels: 3, background: "white" },
    })
      .png()
      .toBuffer();
    await expect(processImage(huge, "image/png")).rejects.toThrow(
      "40 million pixels",
    );
  });
  it("uses server-only no-overwrite requests and hides provider errors", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("SUPABASE_URL", "https://nsbxedrbzdqikjowbusp.supabase.co");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "goody-verse-media");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_unit_test_fixture");
    const request = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockRejectedValueOnce(new Error("private provider detail"));
    vi.stubGlobal("fetch", request);
    const storage = new SupabaseStorage();
    const key = `assets/${randomUUID()}/source.webp`;
    await storage.upload(key, new Uint8Array([1]), "image/webp");
    expect(request.mock.calls[0][1]).toMatchObject({
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { "x-upsert": "false", apikey: "sb_secret_unit_test_fixture" },
    });
    expect(request.mock.calls[0][1].headers).not.toHaveProperty(
      "Authorization",
    );
    await expect(storage.download(key)).rejects.toThrow(
      "The image is unavailable.",
    );
  });
  it("bounds streamed storage downloads without trusting content-length", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("SUPABASE_URL", "https://nsbxedrbzdqikjowbusp.supabase.co");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "goody-verse-media");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_unit_test_fixture");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(new Uint8Array(6_000_001), {
          headers: { "content-length": "1" },
        }),
      ),
    );
    await expect(
      new SupabaseStorage().download(`assets/${randomUUID()}/source.webp`),
    ).rejects.toThrow("The image is unavailable.");
  });
  it("keeps test storage isolated, append-only and copied on reads", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("TEST_STORAGE_MODE", "fake");
    const storage = new LocalTestStorage();
    const key = `assets/${randomUUID()}/source.webp`;
    const original = new Uint8Array([1, 2, 3]);
    await storage.upload(key, original, "image/webp");
    original[0] = 0;
    expect((await storage.download(key))[0]).toBe(1);
    await expect(storage.upload(key, original, "image/webp")).rejects.toThrow();
    vi.stubEnv("NODE_ENV", "production");
    await expect(storage.download(key)).rejects.toThrow();
    expect(() => new LocalTestStorage()).toThrow();
  });
});
