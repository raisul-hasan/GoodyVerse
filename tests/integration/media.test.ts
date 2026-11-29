import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createFixture, database } from "./setup";

describe("private media reference database integrity", () => {
  async function asset(status: "pending" | "ready" = "ready") {
    const fixture = await createFixture();
    const image = await database.mediaAsset.create({
      data: {
        uploadedById: fixture.actor.id,
        bucket: "integration-only",
        objectKey: `assets/${randomUUID()}/source.webp`,
        contentType: "image/webp",
        bytes: 100,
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
