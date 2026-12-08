import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { createAssuredFixture, createFixture, database } from "./setup";
import {
  uploadMedia,
  readMediaBytes,
  archiveMedia,
  getPreviewMediaMetadata,
} from "../../src/server/media/service";
import { LocalTestStorage } from "../../src/server/media/providers/local-test-storage";
import { processImage } from "../../src/server/media/image-processing";
import type { StorageProvider } from "../../src/server/media/providers/storage-provider";

describe("private media reference database integrity", () => {
  async function asset(status: "pending" | "ready" = "ready") {
    if (status === "ready") {
      const fixture = await createAssuredFixture();
      const bytes = await sharp({
        create: { width: 100, height: 150, channels: 3, background: "white" },
      })
        .png()
        .toBuffer();
      const uploaded = await uploadMedia(
        fixture.session.id,
        {
          metadata: { alt: "Integration fixture cover" },
          bytes,
          declaredType: "image/png",
        },
        { database, storage: new LocalTestStorage() },
      );
      const image = await database.mediaAsset.findUniqueOrThrow({
        where: { id: uploaded.id },
      });
      return { ...fixture, image };
    }
    const fixture = await createFixture();
    const id = randomUUID();
    const processed = await processImage(
      await sharp({
        create: { width: 100, height: 150, channels: 3, background: "white" },
      })
        .png()
        .toBuffer(),
      "image/png",
    );
    const storage = new LocalTestStorage();
    const renditions = [];
    for (const image of processed) {
      const key = `assets/${id}/${image.name}.webp`;
      await storage.upload(key, image.bytes, image.contentType);
      renditions.push({
        name: image.name,
        key,
        bytes: image.bytes.byteLength,
        width: image.width,
        height: image.height,
      });
    }
    const image = await database.mediaAsset.create({
      data: {
        id,
        uploadedById: fixture.actor.id,
        bucket: "goody-verse-media",
        objectKey: `assets/${id}/source.webp`,
        contentType: "image/webp",
        bytes: processed[0].bytes.byteLength,
        renditions,
        width: 100,
        height: 150,
        alt: "Integration fixture cover",
        status,
      },
    });
    return { ...fixture, image };
  }
  it("rejects ready assets without alt text and oversized normalized objects", async () => {
    const { image } = await asset();
    await expect(
      database.mediaAsset.update({
        where: { id: image.id },
        data: { alt: " " },
      }),
    ).rejects.toThrow();
    const { image: pending } = await asset("pending");
    await expect(
      database.mediaAsset.update({
        where: { id: pending.id },
        data: { bytes: 6_000_001 },
      }),
    ).rejects.toThrow();
  });
  it("prevents swapping ready bytes and archiving referenced images", async () => {
    const { image, product } = await asset();
    await expect(
      database.mediaAsset.update({
        where: { id: image.id },
        data: { objectKey: `assets/${randomUUID()}/source.webp` },
      }),
    ).rejects.toThrow();
    await database.productImage.create({
      data: { productId: product.id, mediaAssetId: image.id, isPrimary: true },
    });
    await expect(
      database.mediaAsset.update({
        where: { id: image.id },
        data: { status: "archived" },
      }),
    ).rejects.toThrow();
  });
  it("rejects a variant from a different product and duplicate primary covers", async () => {
    const a = await asset();
    const b = await asset();
    await expect(
      database.productImage.create({
        data: {
          productId: a.product.id,
          variantId: b.variant.id,
          mediaAssetId: a.image.id,
        },
      }),
    ).rejects.toThrow();
    await database.productImage.create({
      data: {
        productId: a.product.id,
        mediaAssetId: a.image.id,
        isPrimary: true,
      },
    });
    await expect(
      database.productImage.create({
        data: {
          productId: a.product.id,
          mediaAssetId: b.image.id,
          isPrimary: true,
        },
      }),
    ).rejects.toThrow();
  });
  it("allows only ready images in snapshot references and protects historical usages", async () => {
    const fixture = await asset("pending");
    const snapshot = await database.publicationSnapshot.create({
      data: {
        productId: fixture.product.id,
        createdById: fixture.actor.id,
        revision: 1,
        data: { slug: `test-${fixture.run}` },
      },
    });
    await expect(
      database.mediaUsage.create({
        data: {
          mediaAssetId: fixture.image.id,
          snapshotId: snapshot.id,
          usageRole: "cover",
        },
      }),
    ).rejects.toThrow();
    await database.mediaAsset.update({
      where: { id: fixture.image.id },
      data: { status: "ready" },
    });
    const usage = await database.mediaUsage.create({
      data: {
        mediaAssetId: fixture.image.id,
        snapshotId: snapshot.id,
        usageRole: "cover",
      },
    });
    await expect(
      database.mediaUsage.update({
        where: { id: usage.id },
        data: { usageRole: "changed" },
      }),
    ).rejects.toThrow();
    await expect(
      database.mediaAsset.update({
        where: { id: fixture.image.id },
        data: { status: "archived" },
      }),
    ).rejects.toThrow();
  });
});

describe("guarded normalized private-media services", () => {
  const metadata = {
    alt: "Service fixture cover",
    caption: "",
    focalX: 50,
    focalY: 50,
  };
  async function image() {
    return sharp({
      create: {
        width: 60,
        height: 90,
        channels: 3,
        background: { r: 80, g: 100, b: 90 },
      },
    })
      .png()
      .toBuffer();
  }
  it("keeps uploads private, grants preview only to assured admins and serves only the current published reference", async () => {
    const fixture = await createAssuredFixture();
    const storage = new LocalTestStorage();
    const services = { database, storage };
    const asset = await uploadMedia(
      fixture.session.id,
      { metadata, bytes: await image(), declaredType: "image/png" },
      services,
    );
    expect(asset.status).toBe("ready");
    const details = await getPreviewMediaMetadata(
      fixture.session.id,
      [asset.id],
      database,
    );
    expect(details.length).toBe(1);
    expect("objectKey" in details[0]).toBe(false);
    expect(
      Object.keys(asset).some((key) =>
        ["bucket", "objectKey", "renditions", "uploadedById"].includes(key),
      ),
    ).toBe(false);
    const previewInput = { id: asset.id, rendition: "720", preview: true };
    const preview = await readMediaBytes(
      previewInput,
      fixture.session.id,
      services,
    );
    expect((await sharp(preview).metadata()).format).toBe("webp");
    await expect(
      readMediaBytes(previewInput, null, services),
    ).rejects.toThrow();
    await expect(
      readMediaBytes({ ...previewInput, preview: false }, null, services),
    ).rejects.toThrow();
    const slug = "media-" + fixture.run;
    const snapshot = await database.publicationSnapshot.create({
      data: {
        productId: fixture.product.id,
        createdById: fixture.actor.id,
        revision: 1,
        data: { slug },
      },
    });
    await database.mediaUsage.create({
      data: {
        mediaAssetId: asset.id,
        snapshotId: snapshot.id,
        usageRole: "published",
      },
    });
    await database.product.update({
      where: { id: fixture.product.id },
      data: {
        status: "published",
        publishedSnapshotId: snapshot.id,
        publishedSlug: slug,
        publishedAt: new Date(),
      },
    });
    expect(
      (
        await readMediaBytes(
          { ...previewInput, preview: false },
          null,
          services,
        )
      ).byteLength,
    ).toBe(preview.byteLength);
    const replacement = await database.publicationSnapshot.create({
      data: {
        productId: fixture.product.id,
        createdById: fixture.actor.id,
        revision: 2,
        data: { slug },
      },
    });
    await database.product.update({
      where: { id: fixture.product.id },
      data: { publishedSnapshotId: replacement.id },
    });
    await expect(
      readMediaBytes({ ...previewInput, preview: false }, null, services),
    ).rejects.toThrow();
    await expect(
      archiveMedia(fixture.session.id, asset.id, database),
    ).rejects.toThrow("history");
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "customer" },
    });
    await expect(
      getPreviewMediaMetadata(fixture.session.id, [asset.id], database),
    ).rejects.toThrow();
    await expect(
      readMediaBytes(previewInput, fixture.session.id, services),
    ).rejects.toThrow();
  });
  it("rejects corrupt/disallowed/unauthorized input before creating a media record", async () => {
    const fixture = await createAssuredFixture();
    const services = { database, storage: new LocalTestStorage() };
    const before = await database.mediaAsset.count({
      where: { uploadedById: fixture.actor.id },
    });
    await expect(
      uploadMedia(
        fixture.session.id,
        {
          metadata,
          bytes: new Uint8Array([1, 2, 3]),
          declaredType: "image/png",
        },
        services,
      ),
    ).rejects.toThrow();
    await expect(
      uploadMedia(
        fixture.session.id,
        {
          metadata,
          bytes: new Uint8Array([1, 2, 3]),
          declaredType: "image/svg+xml",
        },
        services,
      ),
    ).rejects.toThrow();
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "staff" },
    });
    await expect(
      uploadMedia(
        fixture.session.id,
        { metadata, bytes: await image(), declaredType: "image/png" },
        services,
      ),
    ).rejects.toThrow();
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: fixture.actor.id },
      }),
    ).toBe(before);
  });
  it("retains a failed private record on provider failure and never finalizes after assurance revocation", async () => {
    const failed = await createAssuredFixture();
    const unavailable: StorageProvider = {
      async upload() {
        throw new Error("Fixture provider unavailable");
      },
      async download() {
        throw new Error("Fixture provider unavailable");
      },
    };
    await expect(
      uploadMedia(
        failed.session.id,
        { metadata, bytes: await image(), declaredType: "image/png" },
        { database, storage: unavailable },
      ),
    ).rejects.toThrow("could not be stored");
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: failed.actor.id, status: "failed" },
      }),
    ).toBe(1);
    const revoked = await createAssuredFixture();
    const privateStorage = new LocalTestStorage();
    let first = true;
    const revoking: StorageProvider = {
      async upload(key, bytes, contentType) {
        await privateStorage.upload(key, bytes, contentType);
        if (first) {
          first = false;
          await database.user.update({
            where: { id: revoked.actor.id },
            data: { securityVersion: { increment: 1 } },
          });
        }
      },
      download: (key) => privateStorage.download(key),
    };
    await expect(
      uploadMedia(
        revoked.session.id,
        { metadata, bytes: await image(), declaredType: "image/png" },
        { database, storage: revoking },
      ),
    ).rejects.toThrow();
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: revoked.actor.id, status: "ready" },
      }),
    ).toBe(0);
    expect(
      await database.mediaAsset.count({
        where: { uploadedById: revoked.actor.id, status: "pending" },
      }),
    ).toBe(1);
  });
});
