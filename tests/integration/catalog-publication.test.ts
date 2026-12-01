import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createAssuredFixture, createFixture, database } from "./setup";
import {
  createProductDraft,
  getProductDraft,
  saveProductDraft,
} from "../../src/server/catalog/admin";
import {
  getProductPreview,
  publishProduct,
  archiveProduct,
} from "../../src/server/catalog/publication";
import { getPublishedProductBySlug } from "../../src/server/catalog/public";
import {
  saveTaxonomyDraft,
  setTaxonomyPublication,
} from "../../src/server/catalog/taxonomy";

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

describe("guarded draft and publication services", () => {
  async function completeDraft() {
    const fixture = await createAssuredFixture();
    const sessionId = fixture.session.id;
    const createTaxonomy = async (kind: "author" | "category") => {
      const row = await saveTaxonomyDraft(
        sessionId,
        {
          kind,
          version: 0,
          name: "Service fixture " + kind,
          slug: kind + "-" + randomUUID(),
          description: [],
          type: kind === "category" ? "book" : null,
          parentId: null,
          imageMediaId: null,
          sortOrder: 0,
        },
        database,
      );
      await setTaxonomyPublication(
        sessionId,
        { kind, ...row, operation: "publish" },
        database,
      );
      return row.id;
    };
    const authorId = await createTaxonomy("author");
    const categoryId = await createTaxonomy("category");
    const mediaId = randomUUID();
    await database.mediaAsset.create({
      data: {
        id: mediaId,
        bucket: "goody-verse-media",
        objectKey: "assets/" + mediaId + "/source.webp",
        contentType: "image/webp",
        bytes: 123,
        width: 600,
        height: 900,
        alt: "Service fixture cover",
        status: "ready",
        uploadedById: fixture.actor.id,
      },
    });
    const created = await createProductDraft(
      sessionId,
      { type: "book" },
      database,
    );
    const initial = await getProductDraft(sessionId, created.id, database);
    const { schema: _schema, ...fields } = initial.draft;
    void _schema;
    const input = {
      ...fields,
      version: initial.version,
      title: "Service fixture book",
      slug: "service-" + randomUUID(),
      summary: "Service fixture summary",
      description: [
        { type: "paragraph" as const, text: "Service fixture description" },
      ],
      authorId,
      categoryIds: [categoryId],
      variants: [
        {
          sku: "SERVICE-" + randomUUID(),
          edition: "Fixture edition",
          format: "Paperback",
          color: null,
          size: null,
          availability: "in_stock",
          weightGrams: null,
          lowStockThreshold: null,
          isActive: true,
          price: "239.99",
          compareAtPrice: "300",
        },
      ],
      images: [{ mediaAssetId: mediaId, variantId: null, isPrimary: true }],
    };
    const saved = await saveProductDraft(sessionId, input, database);
    return { ...fixture, sessionId, input, saved, categoryId, mediaId };
  }
  it("keeps saved draft price/title/URL/selection private until deliberate republication, then archives", async () => {
    const fixture = await completeDraft();
    const { sessionId, saved, input } = fixture;
    expect(await getPublishedProductBySlug(input.slug, database)).toBeNull();
    const preview = await getProductPreview(sessionId, saved, database);
    expect(preview.draft.variants[0].pricePoisha).toBe(23999);
    const published = await publishProduct(sessionId, saved, database);
    const live = await getPublishedProductBySlug(input.slug, database);
    expect(live?.title).toBe(input.title);
    expect(live?.variants[0].effectivePricePoisha).toBe(23999);
    const newSlug = "edited-" + randomUUID();
    const changedInput = {
      ...input,
      version: published.version,
      title: "Changed service draft",
      slug: newSlug,
      variants: [
        {
          ...input.variants[0],
          id: preview.draft.variants[0].id,
          price: "400",
          compareAtPrice: "500",
        },
      ],
      images: [],
    };
    const changed = await saveProductDraft(sessionId, changedInput, database);
    expect(
      (await getPublishedProductBySlug(input.slug, database))?.variants[0]
        .effectivePricePoisha,
    ).toBe(23999);
    expect(
      (await getPublishedProductBySlug(input.slug, database))?.images.length,
    ).toBe(1);
    expect(await getPublishedProductBySlug(newSlug, database)).toBeNull();
    expect(
      (await getProductDraft(sessionId, saved.id, database)).draft.images,
    ).toEqual([]);
    expect(
      await database.productImage.count({ where: { productId: saved.id } }),
    ).toBe(1);
    await expect(publishProduct(sessionId, changed, database)).rejects.toThrow(
      "primary product image",
    );
    const restored = await saveProductDraft(
      sessionId,
      { ...changedInput, version: changed.version, images: input.images },
      database,
    );
    const republished = await publishProduct(sessionId, restored, database);
    expect(await getPublishedProductBySlug(input.slug, database)).toBeNull();
    expect(
      (await getPublishedProductBySlug(newSlug, database))?.variants[0]
        .effectivePricePoisha,
    ).toBe(40000);
    await archiveProduct(
      sessionId,
      { id: republished.id, version: republished.version },
      database,
    );
    expect(await getPublishedProductBySlug(newSlug, database)).toBeNull();
    expect(
      await database.publicationSnapshot.count({
        where: { productId: saved.id },
      }),
    ).toBe(5);
  });
  it("rejects stale/forged saves and preserves every row when validation fails", async () => {
    const fixture = await completeDraft();
    const before = await database.publicationSnapshot.count({
      where: { productId: fixture.saved.id },
    });
    await expect(
      saveProductDraft(fixture.sessionId, fixture.input, database),
    ).rejects.toThrow("another window");
    await expect(
      saveProductDraft(
        fixture.sessionId,
        { ...fixture.input, version: fixture.saved.version, stock: 999 },
        database,
      ),
    ).rejects.toThrow();
    await expect(
      saveProductDraft(
        fixture.sessionId,
        {
          ...fixture.input,
          version: fixture.saved.version,
          variants: [{ ...fixture.input.variants[0], id: fixture.variant.id }],
        },
        database,
      ),
    ).rejects.toThrow("does not belong");
    expect(
      await database.publicationSnapshot.count({
        where: { productId: fixture.saved.id },
      }),
    ).toBe(before);
    expect(
      (await getProductDraft(fixture.sessionId, fixture.saved.id, database))
        .version,
    ).toBe(fixture.saved.version);
  });
  it("denies merchant services when a session user becomes staff or blocked", async () => {
    const fixture = await completeDraft();
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "staff" },
    });
    await expect(
      createProductDraft(fixture.sessionId, { type: "book" }, database),
    ).rejects.toThrow();
    await expect(
      saveProductDraft(
        fixture.sessionId,
        { ...fixture.input, version: fixture.saved.version },
        database,
      ),
    ).rejects.toThrow();
    await expect(
      getProductPreview(fixture.sessionId, fixture.saved, database),
    ).rejects.toThrow();
    await expect(
      publishProduct(fixture.sessionId, fixture.saved, database),
    ).rejects.toThrow();
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "admin", status: "blocked" },
    });
    await expect(
      archiveProduct(fixture.sessionId, fixture.saved, database),
    ).rejects.toThrow();
  });
});
