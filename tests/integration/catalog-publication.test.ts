import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createFixture, database } from "./setup";

describe("publication database integrity", () => {
  async function publishFixture() {
    const fixture = await createFixture();
    const slug = `published-${fixture.run}`;
    const snapshot = await database.publicationSnapshot.create({
      data: {
        productId: fixture.product.id,
        createdById: fixture.actor.id,
        revision: 1,
        data: { title: "Published integration title", slug },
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
    return { ...fixture, snapshot, slug };
  }
  it("preserves the published URL and snapshot while draft fields change", async () => {
    const { product, snapshot, slug, run } = await publishFixture();
    await database.product.update({
      where: { id: product.id },
      data: {
        title: "Changed draft integration title",
        slug: `draft-${run}`,
        version: { increment: 1 },
      },
    });
    const saved = await database.product.findUniqueOrThrow({
      where: { id: product.id },
      include: { publishedSnapshot: true },
    });
    expect(saved.publishedSlug).toBe(slug);
    expect(saved.publishedSnapshotId).toBe(snapshot.id);
    expect(saved.publishedSnapshot?.data).toEqual({
      title: "Published integration title",
      slug,
    });
    expect(saved.slug).toBe(`draft-${run}`);
  });
  it("rejects a different product's snapshot and mismatched live URL", async () => {
    const a = await publishFixture();
    const b = await createFixture();
    await expect(
      database.product.update({
        where: { id: b.product.id },
        data: {
          status: "published",
          publishedSnapshotId: a.snapshot.id,
          publishedAt: new Date(),
          publishedSlug: `different-${b.run}`,
        },
      }),
    ).rejects.toThrow();
    await expect(
      database.product.update({
        where: { id: a.product.id },
        data: { publishedSlug: `different-${a.run}` },
      }),
    ).rejects.toThrow();
    expect(
      (
        await database.product.findUniqueOrThrow({
          where: { id: a.product.id },
        })
      ).publishedSlug,
    ).toBe(a.slug);
  });
  it("enforces one real source per snapshot, even when both source FKs exist", async () => {
    const { product, actor } = await createFixture();
    const author = await database.author.create({
      data: {
        name: "Integration author",
        createdById: actor.id,
        updatedById: actor.id,
      },
    });
    await expect(
      database.publicationSnapshot.create({
        data: { createdById: actor.id, revision: 1, data: {} },
      }),
    ).rejects.toThrow();
    await expect(
      database.publicationSnapshot.create({
        data: {
          productId: product.id,
          authorId: author.id,
          createdById: actor.id,
          revision: 1,
          data: {},
        },
      }),
    ).rejects.toThrow();
    expect(
      await database.publicationSnapshot.count({
        where: { productId: product.id },
      }),
    ).toBe(0);
  });
  it("prevents duplicate live slugs across separate published products", async () => {
    const a = await publishFixture();
    const b = await createFixture();
    const snapshot = await database.publicationSnapshot.create({
      data: {
        productId: b.product.id,
        createdById: b.actor.id,
        revision: 1,
        data: { slug: a.slug, title: "Integration collision" },
      },
    });
    await expect(
      database.product.update({
        where: { id: b.product.id },
        data: {
          status: "published",
          publishedAt: new Date(),
          publishedSlug: a.slug,
          publishedSnapshotId: snapshot.id,
        },
      }),
    ).rejects.toThrow();
    expect(
      (
        await database.product.findUniqueOrThrow({
          where: { id: b.product.id },
        })
      ).status,
    ).toBe("draft");
  });
  it("rejects snapshot rewrites and publication without a snapshot", async () => {
    const fixture = await publishFixture();
    await expect(
      database.publicationSnapshot.update({
        where: { id: fixture.snapshot.id },
        data: { data: { slug: fixture.slug, title: "Rewritten" } },
      }),
    ).rejects.toThrow();
    const other = await createFixture();
    await expect(
      database.product.update({
        where: { id: other.product.id },
        data: {
          status: "published",
          publishedAt: new Date(),
          publishedSlug: `missing-${randomUUID()}`,
        },
      }),
    ).rejects.toThrow();
  });
});
