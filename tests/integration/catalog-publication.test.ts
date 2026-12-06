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
import {
  getPublishedProductBySlug,
  getPublishedCollectionBySlug,
  getPublishedProducts,
  getPublishedVariantOptions,
  getPublishedCollectionSnapshot,
  getPublishedCollections,
  getPublishedProductCount,
  getPublishedCategoryCounts,
} from "../../src/server/catalog/public";
import {
  saveCollectionDraft,
  getCollectionDraft,
  listCollectionDrafts,
  setCollectionPublication,
} from "../../src/server/catalog/collections";
import {
  saveTaxonomyDraft,
  setTaxonomyPublication,
  getTaxonomyDraft,
} from "../../src/server/catalog/taxonomy";
import { adjustInventory } from "../../src/server/inventory/service";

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
  async function completeDraft(type: "book" | "stationery" = "book") {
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
          type: kind === "category" ? type : null,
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
    const created = await createProductDraft(sessionId, { type }, database);
    const initial = await getProductDraft(sessionId, created.id, database);
    const { schema: _schema, media: _media, ...fields } = initial.draft;
    void _schema;
    void _media;
    const input = {
      ...fields,
      version: initial.version,
      title: "Service fixture book",
      slug: "service-" + randomUUID(),
      summary: "Service fixture summary",
      description: [
        { type: "paragraph" as const, text: "Service fixture description" },
        {
          type: "image" as const,
          mediaAssetId: mediaId,
          caption: "Body image fixture",
        },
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
  it("groups category counts by published type without counting active variants twice", async () => {
    const book = await completeDraft();
    const stationery = await completeDraft("stationery");
    const preview = await getProductDraft(
      book.sessionId,
      book.saved.id,
      database,
    );
    const saved = await saveProductDraft(
      book.sessionId,
      {
        ...book.input,
        version: book.saved.version,
        variants: [
          { ...book.input.variants[0], id: preview.draft.variants[0].id },
          { ...book.input.variants[0], sku: "COUNT-" + randomUUID() },
        ],
      },
      database,
    );
    await publishProduct(book.sessionId, saved, database);
    await publishProduct(stationery.sessionId, stationery.saved, database);
    const empty = await saveTaxonomyDraft(
      book.sessionId,
      {
        kind: "category",
        version: 0,
        name: "Empty count fixture",
        slug: "count-empty-" + randomUUID(),
        description: [],
        type: "book",
        parentId: null,
        imageMediaId: null,
        sortOrder: 0,
      },
      database,
    );
    await setTaxonomyPublication(
      book.sessionId,
      { kind: "category", ...empty, operation: "publish" },
      database,
    );
    const counts = await getPublishedCategoryCounts(database);
    expect(counts.get(book.categoryId)).toEqual({
      all: 1,
      book: 1,
      stationery: 0,
    });
    expect(counts.get(stationery.categoryId)).toEqual({
      all: 1,
      book: 0,
      stationery: 1,
    });
    expect(counts.get(empty.id)).toBeUndefined();
    for (const categoryId of [
      book.categoryId,
      stationery.categoryId,
      empty.id,
    ]) {
      for (const type of [null, "book", "stationery"] as const)
        expect(counts.get(categoryId)?.[type ?? "all"] ?? 0).toBe(
          await getPublishedProductCount(
            { categoryId, ...(type ? { type } : {}) },
            database,
          ),
        );
    }
  });
  it("keeps grouped counts on current publications across draft edits, activation, scheduling and archive", async () => {
    const fixture = await completeDraft();
    const { sessionId, categoryId } = fixture;
    const assertCount = async (expected: number) => {
      const counts = await getPublishedCategoryCounts(database);
      expect(counts.get(categoryId)?.all ?? 0).toBe(expected);
      expect(counts.get(categoryId)?.book ?? 0).toBe(
        await getPublishedProductCount({ categoryId, type: "book" }, database),
      );
    };
    await assertCount(0); // A complete draft has no current publication pointer.
    const published = await publishProduct(sessionId, fixture.saved, database);
    await assertCount(1);
    const preview = await getProductDraft(
      sessionId,
      fixture.saved.id,
      database,
    );
    const edited = await saveProductDraft(
      sessionId,
      {
        ...fixture.input,
        version: published.version,
        categoryIds: [],
        variants: [
          { ...fixture.input.variants[0], id: preview.draft.variants[0].id },
        ],
      },
      database,
    );
    await assertCount(1); // Mutable category relations no longer contain membership.
    await database.variant.updateMany({
      where: { productId: fixture.saved.id },
      data: { isActive: false },
    });
    await assertCount(0);
    await database.variant.updateMany({
      where: { productId: fixture.saved.id },
      data: { isActive: true },
    });
    const publication = await database.product.findUniqueOrThrow({
      where: { id: fixture.saved.id },
    });
    await database.product.update({
      where: { id: fixture.saved.id },
      data: { publishedAt: new Date(Date.now() + 86_400_000) },
    });
    await assertCount(0);
    await database.product.update({
      where: { id: fixture.saved.id },
      data: { publishedAt: publication.publishedAt },
    });
    await assertCount(1);
    await archiveProduct(sessionId, edited, database);
    await assertCount(0); // Retained publication snapshots are historical after archive.
  });
  it("deduplicates retained snapshot membership and safely ignores absent or non-array membership", async () => {
    // Domain-integrity fixtures intentionally exercise malformed immutable snapshots.
    // The existing setup verifies isolated database ownership before any write.
    const categoryId = randomUUID();
    for (const membership of [
      [categoryId, categoryId],
      null,
      "invalid",
      undefined,
    ]) {
      const fixture = await createFixture();
      const slug = "count-shape-" + fixture.run;
      const snapshot = await database.publicationSnapshot.create({
        data: {
          productId: fixture.product.id,
          createdById: fixture.actor.id,
          revision: 1,
          data: {
            schema: 1,
            type: "book",
            title: "Count integrity fixture",
            slug,
            ...(membership === undefined ? {} : { categoryIds: membership }),
          },
        },
      });
      await database.product.update({
        where: { id: fixture.product.id },
        data: {
          status: "published",
          publishedSlug: slug,
          publishedAt: new Date(),
          publishedSnapshotId: snapshot.id,
        },
      });
    }
    const counts = await getPublishedCategoryCounts(database);
    expect(counts.get(categoryId)).toEqual({ all: 1, book: 1, stationery: 0 });
    expect(counts.get(categoryId)?.all).toBe(
      await getPublishedProductCount({ categoryId }, database),
    );
  });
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
    expect(live?.media[0].alt).toBe("Service fixture cover");
    await database.mediaAsset.update({
      where: { id: fixture.mediaId },
      data: { alt: "Changed private product image" },
    });
    expect(
      (await getPublishedProductBySlug(input.slug, database))?.media[0].alt,
    ).toBe("Service fixture cover");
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
    expect(
      (await getPublishedProductBySlug(newSlug, database))?.media[0].alt,
    ).toBe("Changed private product image");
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
  it("keeps ordered collection selections, story, URL and image metadata isolated until republication", async () => {
    const a = await completeDraft();
    const b = await completeDraft();
    await publishProduct(a.sessionId, a.saved, database);
    const publishedB = await publishProduct(b.sessionId, b.saved, database);
    const slug = "collection-" + randomUUID();
    const input = {
      version: 0,
      name: "Collection service fixture",
      slug,
      description: [{ type: "paragraph" as const, text: "Published story" }],
      imageMediaId: a.mediaId,
      productIds: [b.saved.id, a.saved.id],
      isFeatured: true,
      sortOrder: 2,
    };
    const saved = await saveCollectionDraft(a.sessionId, input, database);
    expect(await getPublishedCollectionBySlug(slug, database)).toBeNull();
    const published = await setCollectionPublication(
      a.sessionId,
      { ...saved, operation: "publish" },
      database,
    );
    expect(
      (await getPublishedCollectionBySlug(slug, database))?.products.map(
        (product) => product.id,
      ),
    ).toEqual(input.productIds);
    expect(
      (await getPublishedCollectionSnapshot(slug, database))?.productIds,
    ).toEqual(input.productIds);
    expect(
      (await getPublishedCollections(database)).some(
        (item) => item.id === saved.id,
      ),
    ).toBe(true);
    await database.mediaAsset.update({
      where: { id: a.mediaId },
      data: { alt: "Edited private metadata", focalX: 0 },
    });
    const changedInput = {
      ...input,
      ...published,
      slug: "changed-" + randomUUID(),
      name: "Changed private collection",
      productIds: [a.saved.id],
    };
    const changed = await saveCollectionDraft(
      a.sessionId,
      changedInput,
      database,
    );
    const live = await getPublishedCollectionBySlug(slug, database);
    expect(
      await getPublishedProductCount({ ids: live!.productIds }, database),
    ).toBe(2);
    expect(live?.name).toBe(input.name);
    expect(live?.media[0].alt).toBe("Service fixture cover");
    expect(live?.media[0].focalX).toBe(50);
    expect(live?.productIds).toEqual(input.productIds);
    expect(
      await getPublishedCollectionBySlug(changedInput.slug, database),
    ).toBeNull();
    expect(
      (await getCollectionDraft(a.sessionId, saved.id, database)).draft
        .productIds,
    ).toEqual([a.saved.id]);
    expect(
      await database.collectionProduct.count({
        where: { collectionId: saved.id },
      }),
    ).toBe(2);
    const republished = await setCollectionPublication(
      a.sessionId,
      { ...changed, operation: "publish" },
      database,
    );
    expect(await getPublishedCollectionBySlug(slug, database)).toBeNull();
    const newer = await getPublishedCollectionBySlug(
      changedInput.slug,
      database,
    );
    expect(newer?.productIds).toEqual([a.saved.id]);
    expect(
      await getPublishedProductCount({ ids: newer!.productIds }, database),
    ).toBe(1);
    expect(newer?.media[0].alt).toBe("Edited private metadata");
    expect(newer?.media[0].focalX).toBe(0);
    await archiveProduct(
      a.sessionId,
      {
        id: a.saved.id,
        version: (await getProductDraft(a.sessionId, a.saved.id, database))
          .version,
      },
      database,
    );
    expect(
      (await getPublishedCollectionBySlug(changedInput.slug, database))
        ?.products,
    ).toEqual([]);
    expect(
      await getPublishedProductCount({ ids: newer!.productIds }, database),
    ).toBe(0);
    await setCollectionPublication(
      a.sessionId,
      { ...republished, operation: "archive" },
      database,
    );
    expect(
      await getPublishedCollectionBySlug(changedInput.slug, database),
    ).toBeNull();
    expect(
      (await getProductDraft(b.sessionId, publishedB.id, database)).status,
    ).toBe("published");
    expect(
      await database.collectionProduct.count({
        where: { collectionId: saved.id },
      }),
    ).toBe(2);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(5);
  });
  it("rejects incomplete collection publication and forged memberships without partial writes", async () => {
    const fixture = await completeDraft();
    const input = {
      version: 0,
      name: "Incomplete fixture",
      slug: null,
      description: [],
      imageMediaId: null,
      productIds: [fixture.saved.id],
      isFeatured: false,
      sortOrder: 0,
    };
    const saved = await saveCollectionDraft(fixture.sessionId, input, database);
    await expect(
      setCollectionPublication(
        fixture.sessionId,
        { ...saved, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("URL slug");
    const withSlug = await saveCollectionDraft(
      fixture.sessionId,
      { ...input, ...saved, slug: "incomplete-" + randomUUID() },
      database,
    );
    await expect(
      setCollectionPublication(
        fixture.sessionId,
        { ...withSlug, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("Publish the selected products");
    await expect(
      saveCollectionDraft(
        fixture.sessionId,
        { ...input, ...withSlug, productIds: [randomUUID()] },
        database,
      ),
    ).rejects.toThrow("current products");
    await expect(
      saveCollectionDraft(
        fixture.sessionId,
        {
          ...input,
          ...withSlug,
          productIds: [fixture.saved.id, fixture.saved.id],
        },
        database,
      ),
    ).rejects.toThrow("only once");
    await expect(
      saveCollectionDraft(
        fixture.sessionId,
        { ...input, ...withSlug, imageMediaId: randomUUID() },
        database,
      ),
    ).rejects.toThrow("ready images");
    await expect(
      saveCollectionDraft(
        fixture.sessionId,
        { ...input, ...withSlug, actorId: fixture.actor.id },
        database,
      ),
    ).rejects.toThrow();
    expect(
      (await getCollectionDraft(fixture.sessionId, saved.id, database)).version,
    ).toBe(withSlug.version);
    expect(
      await database.publicationSnapshot.count({
        where: { collectionId: saved.id },
      }),
    ).toBe(2);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(2);
    const empty = await saveCollectionDraft(
      fixture.sessionId,
      { ...input, ...withSlug, slug: "empty-" + randomUUID(), productIds: [] },
      database,
    );
    await setCollectionPublication(
      fixture.sessionId,
      { ...empty, operation: "publish" },
      database,
    );
  });
  it("allows exactly one concurrent collection save and retains the losing editor's history", async () => {
    const fixture = await createAssuredFixture();
    const input = {
      version: 0,
      name: "Concurrent fixture",
      slug: null,
      description: [],
      imageMediaId: null,
      productIds: [],
      isFeatured: false,
      sortOrder: 0,
    };
    const saved = await saveCollectionDraft(
      fixture.session.id,
      input,
      database,
    );
    const results = await Promise.allSettled([
      saveCollectionDraft(
        fixture.session.id,
        { ...input, ...saved, name: "Winner A" },
        database,
      ),
      saveCollectionDraft(
        fixture.session.id,
        { ...input, ...saved, name: "Winner B" },
        database,
      ),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(
      rejected?.status === "rejected" &&
        rejected.reason instanceof Error &&
        rejected.reason.message.includes("another window"),
    ).toBe(true);
    expect(
      await database.publicationSnapshot.count({
        where: { collectionId: saved.id },
      }),
    ).toBe(2);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(2);
  });
  it("denies collection reads, writes and publication to changed roles, missing factors and expired sessions", async () => {
    const fixture = await createAssuredFixture();
    const input = {
      version: 0,
      name: "Guarded fixture",
      slug: null,
      description: [],
      imageMediaId: null,
      productIds: [],
      isFeatured: false,
      sortOrder: 0,
    };
    const saved = await saveCollectionDraft(
      fixture.session.id,
      input,
      database,
    );
    for (const role of ["staff", "customer"] as const) {
      await database.user.update({
        where: { id: fixture.actor.id },
        data: { role },
      });
      await expect(
        listCollectionDrafts(fixture.session.id, "", database),
      ).rejects.toThrow();
      await expect(
        getCollectionDraft(fixture.session.id, saved.id, database),
      ).rejects.toThrow();
      await expect(
        saveCollectionDraft(
          fixture.session.id,
          { ...input, ...saved },
          database,
        ),
      ).rejects.toThrow();
      await expect(
        setCollectionPublication(
          fixture.session.id,
          { ...saved, operation: "archive" },
          database,
        ),
      ).rejects.toThrow();
    }
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "admin", twoFactorEnabled: false },
    });
    await expect(
      getCollectionDraft(fixture.session.id, saved.id, database),
    ).rejects.toThrow();
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { twoFactorEnabled: true },
    });
    await database.session.update({
      where: { id: fixture.session.id },
      data: { expiresAt: new Date(0) },
    });
    await expect(
      saveCollectionDraft(fixture.session.id, { ...input, ...saved }, database),
    ).rejects.toThrow();
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(1);
  });
  it("sorts and filters only published prices, metadata and options while stock stays live", async () => {
    const a = await completeDraft();
    const b = await completeDraft();
    const replacementAuthor = await getTaxonomyDraft(
      b.sessionId,
      { kind: "author", id: b.input.authorId },
      database,
    );
    const {
      schema: authorSchema,
      media: authorMedia,
      ...authorFields
    } = replacementAuthor.draft;
    void authorSchema;
    void authorMedia;
    const replacementName = "replacement-author-" + randomUUID();
    const replacementSaved = await saveTaxonomyDraft(
      b.sessionId,
      {
        ...authorFields,
        version: replacementAuthor.version,
        name: replacementName,
      },
      database,
    );
    await setTaxonomyPublication(
      b.sessionId,
      { ...replacementSaved, kind: "author", operation: "publish" },
      database,
    );
    const second = await getProductDraft(b.sessionId, b.saved.id, database);
    const bSaved = await saveProductDraft(
      b.sessionId,
      {
        ...b.input,
        version: b.saved.version,
        title: "Catalog public fixture B",
        variants: [
          {
            ...b.input.variants[0],
            id: second.draft.variants[0].id,
            price: "499.50",
            compareAtPrice: "600",
            format: "Hardcover",
          },
        ],
      },
      database,
    );
    const aPublished = await publishProduct(a.sessionId, a.saved, database);
    await publishProduct(b.sessionId, bSaved, database);
    const ids = [a.saved.id, b.saved.id];
    const initial = await getProductDraft(a.sessionId, a.saved.id, database);
    const variantId = initial.draft.variants[0].id;
    await adjustInventory(
      a.sessionId,
      {
        variantId,
        delta: 2,
        reason: "restock",
        note: "Public catalog integration fixture receipt",
        submissionKey: randomUUID(),
      },
      database,
    );
    expect(
      (
        await getPublishedProducts({ ids, sort: "price-asc" }, database)
      ).products.map((item) => item.id),
    ).toEqual(ids);
    expect(
      (
        await getPublishedProducts({ ids, sort: "price-desc" }, database)
      ).products.map((item) => item.id),
    ).toEqual([...ids].reverse());
    expect(
      (
        await getPublishedProducts(
          { ids, minPrice: "300", maxPrice: "500" },
          database,
        )
      ).products.map((item) => item.id),
    ).toEqual([b.saved.id]);
    expect(
      (
        await getPublishedProducts({ ids, q: replacementName }, database)
      ).products.map((item) => item.id),
    ).toEqual([b.saved.id]);
    expect(
      (
        await getPublishedProducts({ ids, format: "Hardcover" }, database)
      ).products.map((item) => item.id),
    ).toEqual([b.saved.id]);
    expect(
      (await getPublishedProducts({ ids, categoryId: a.categoryId }, database))
        .total,
    ).toBe(1);
    expect(
      (
        await getPublishedProducts({ ids, inStock: true }, database)
      ).products.map((item) => item.id),
    ).toEqual([a.saved.id]);
    const privateTitle = "private-catalog-" + randomUUID();
    expect(
      await getPublishedProductCount({ categoryId: a.categoryId }, database),
    ).toBe(1);
    const privateFormat = "private-format-" + randomUUID();
    const privateSku = ("PRIVATE-" + randomUUID()).toUpperCase();
    const changed = await saveProductDraft(
      a.sessionId,
      {
        ...a.input,
        version: aPublished.version,
        title: privateTitle,
        authorId: b.input.authorId,
        categoryIds: [],
        variants: [
          {
            ...a.input.variants[0],
            id: variantId,
            price: "999",
            compareAtPrice: "1200",
            availability: "out_of_stock",
            isActive: false,
            format: privateFormat,
          },
          {
            ...a.input.variants[0],
            sku: privateSku,
            price: "19.99",
            compareAtPrice: null,
            format: "Private fixture format",
          },
        ],
      },
      database,
    );
    const projected = await database.variant.findUniqueOrThrow({
      where: { id: variantId },
    });
    expect(projected.pricePoisha).toBe(23999);
    expect(projected.isActive).toBe(true);
    expect(projected.availability).toBe("in_stock");
    expect(projected.format).toBe("Paperback");
    expect(
      (await database.product.findUniqueOrThrow({ where: { id: a.saved.id } }))
        .authorId,
    ).toBe(a.input.authorId);
    expect(
      (
        await getPublishedProducts({ ids, q: replacementName }, database)
      ).products.map((item) => item.id),
    ).toEqual([b.saved.id]);
    expect(
      (await getPublishedVariantOptions(database)).formats.includes(
        privateFormat,
      ),
    ).toBe(false);
    const draft = await getProductDraft(a.sessionId, a.saved.id, database);
    expect(
      await getPublishedProductCount({ categoryId: a.categoryId }, database),
    ).toBe(1);
    const newVariant = draft.draft.variants.find(
      (item) => item.sku === privateSku,
    )!;
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: newVariant.id },
        })
      ).isActive,
    ).toBe(false);
    expect(
      (await getPublishedProducts({ ids, q: privateTitle }, database)).total,
    ).toBe(0);
    expect(
      (
        await getPublishedProducts(
          { ids, format: "Private fixture format" },
          database,
        )
      ).total,
    ).toBe(0);
    expect(
      (await getPublishedProducts({ ids, categoryId: a.categoryId }, database))
        .total,
    ).toBe(1);
    expect(
      (
        await getPublishedProducts(
          { ids, sort: "price-asc", inStock: true },
          database,
        )
      ).products.map((item) => item.id),
    ).toEqual([a.saved.id]);
    expect(
      JSON.stringify(
        (await getPublishedProducts({ ids }, database)).products,
      ).includes(privateSku),
    ).toBe(false);
    const restored = await saveProductDraft(
      a.sessionId,
      {
        ...a.input,
        version: changed.version,
        title: privateTitle,
        authorId: draft.draft.authorId,
        variants: draft.draft.variants.map((item) => ({
          ...a.input.variants[0],
          id: item.id,
          sku: item.sku,
          price: item.id === variantId ? "999" : "19.99",
          compareAtPrice: null,
          format: item.format,
          availability: item.availability,
          isActive: item.isActive,
        })),
      },
      database,
    );
    const republished = await publishProduct(a.sessionId, restored, database);
    const live = await getPublishedProductBySlug(a.input.slug, database);
    expect(live?.variants).toHaveLength(1);
    expect(live?.authorId).toBe(b.input.authorId);
    expect(
      (await getPublishedProducts({ ids, q: replacementName }, database)).total,
    ).toBe(2);
    expect(live?.variants[0].id).toBe(newVariant.id);
    expect(JSON.stringify(live).includes(initial.draft.variants[0].sku)).toBe(
      false,
    );
    expect(
      (await getProductDraft(a.sessionId, a.saved.id, database)).draft.variants,
    ).toHaveLength(2);
    expect(
      (await getPublishedProducts({ ids, q: privateTitle }, database)).total,
    ).toBe(1);
    expect(
      (
        await getPublishedProducts({ ids, maxPrice: "20" }, database)
      ).products.map((item) => item.id),
    ).toEqual([a.saved.id]);
    expect(
      (await getPublishedProducts({ ids, inStock: true }, database)).total,
    ).toBe(0);
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variantId } }))
        .stock,
    ).toBe(2);
    await archiveProduct(
      a.sessionId,
      { id: a.saved.id, version: republished.version },
      database,
    );
    expect(
      (await getPublishedProducts({ ids }, database)).products.map(
        (item) => item.id,
      ),
    ).toEqual([b.saved.id]);
    await expect(
      getPublishedProducts({ ids, minPrice: "30", maxPrice: "20" }, database),
    ).rejects.toThrow("minimum price");
    await expect(
      getPublishedProducts({ ids, page: -1 }, database),
    ).rejects.toThrow();
  });
  it("paginates tied published prices consistently and searches the published author name", async () => {
    const fixture = await completeDraft();
    const ids = [fixture.saved.id];
    await publishProduct(fixture.sessionId, fixture.saved, database);
    for (let index = 0; index < 12; index++) {
      const created = await createProductDraft(
        fixture.sessionId,
        { type: "book" },
        database,
      );
      const saved = await saveProductDraft(
        fixture.sessionId,
        {
          ...fixture.input,
          id: created.id,
          version: 0,
          slug: "page-fixture-" + randomUUID(),
          variants: [
            { ...fixture.input.variants[0], sku: "PAGE-" + randomUUID() },
          ],
        },
        database,
      );
      await publishProduct(fixture.sessionId, saved, database);
      ids.push(created.id);
    }
    const expected = [...ids].sort();
    const first = await getPublishedProducts(
      { ids, sort: "price-asc", pageSize: 12, page: 1 },
      database,
    );
    const second = await getPublishedProducts(
      { ids, sort: "price-asc", pageSize: 12, page: 2 },
      database,
    );
    expect(first.total).toBe(13);
    const nine = await getPublishedProducts(
      { ids, sort: "price-asc", pageSize: 9 },
      database,
    );
    const nineNext = await getPublishedProducts(
      { ids, sort: "price-asc", pageSize: 9, page: 2 },
      database,
    );
    expect(nine.pages).toBe(2);
    expect(nine.products.map((item) => item.id)).toEqual(expected.slice(0, 9));
    expect(nineNext.products.map((item) => item.id)).toEqual(expected.slice(9));
    expect(first.pages).toBe(2);
    expect(first.products.map((item) => item.id)).toEqual(
      expected.slice(0, 12),
    );
    expect(second.products.map((item) => item.id)).toEqual(expected.slice(12));
    expect(
      (
        await getPublishedProducts(
          { ids: [...ids].reverse(), sort: "curated", pageSize: 12 },
          database,
        )
      ).products.map((item) => item.id),
    ).toEqual([...ids].reverse().slice(0, 12));
    expect(
      (await getPublishedProducts({ ids, pageSize: 12, page: 10000 }, database))
        .page,
    ).toBe(2);
    expect((await getPublishedProducts({ ids: [] }, database)).total).toBe(0);
    expect(
      (
        await getPublishedProducts(
          { ids, q: "Service fixture author" },
          database,
        )
      ).total,
    ).toBe(13);
    const author = await getTaxonomyDraft(
      fixture.sessionId,
      { kind: "author", id: fixture.input.authorId },
      database,
    );
    const { schema, media, ...fields } = author.draft;
    void schema;
    void media;
    const name = "private-author-" + randomUUID();
    const savedAuthor = await saveTaxonomyDraft(
      fixture.sessionId,
      { ...fields, version: author.version, name },
      database,
    );
    expect((await getPublishedProducts({ ids, q: name }, database)).total).toBe(
      0,
    );
    expect(
      (
        await getPublishedProducts(
          { ids, q: "Service fixture author" },
          database,
        )
      ).total,
    ).toBe(13);
    await setTaxonomyPublication(
      fixture.sessionId,
      { ...savedAuthor, kind: "author", operation: "publish" },
      database,
    );
    expect((await getPublishedProducts({ ids, q: name }, database)).total).toBe(
      13,
    );
  });
  it("lists only published discounted options, with consistent option prices, filters, stock and draft isolation", async () => {
    const fixture = await completeDraft();
    const before = await getProductDraft(
      fixture.sessionId,
      fixture.saved.id,
      database,
    );
    const input = {
      ...fixture.input,
      version: before.version,
      variants: [
        { ...fixture.input.variants[0], id: before.draft.variants[0].id },
        {
          ...fixture.input.variants[0],
          sku: "NO-SALE-" + randomUUID(),
          edition: "Unreduced option",
          format: "Hardcover",
          price: "100",
          compareAtPrice: null,
        },
        {
          ...fixture.input.variants[0],
          sku: "SALE-HARD-" + randomUUID(),
          edition: "Reduced hardcover",
          format: "Hardcover",
          price: "499.50",
          compareAtPrice: "600",
        },
        {
          ...fixture.input.variants[0],
          sku: "INACTIVE-SALE-" + randomUUID(),
          edition: "Inactive option",
          price: "1",
          compareAtPrice: "10",
          isActive: false,
        },
      ],
    };
    const saved = await saveProductDraft(fixture.sessionId, input, database);
    const ids = [saved.id];
    expect(
      (await getPublishedProducts({ ids, onSale: true }, database)).total,
    ).toBe(0);
    const published = await publishProduct(fixture.sessionId, saved, database);
    const sale = await getPublishedProducts(
      { ids, onSale: true, pageSize: 9 },
      database,
    );
    expect(sale.total).toBe(1);
    expect(sale.pageSize).toBe(9);
    expect(sale.products[0].fromPrice).toEqual({
      effectivePricePoisha: 23999,
      originalPricePoisha: 30000,
      discountPercent: 20,
    });
    expect(sale.products[0].fromPriceScope).toBe("sale");
    expect(sale.products[0].listingVariantIds).toHaveLength(2);
    expect(sale.products[0].variants).toHaveLength(3);
    expect(
      (await getPublishedProductBySlug(input.slug, database))?.fromPrice
        .effectivePricePoisha,
    ).toBe(10000);
    const hardcover = await getPublishedProducts(
      {
        ids,
        onSale: true,
        format: "Hardcover",
        minPrice: "400",
        maxPrice: "550",
        sort: "price-asc",
      },
      database,
    );
    expect(hardcover.total).toBe(1);
    expect(hardcover.products[0].fromPrice.effectivePricePoisha).toBe(49950);
    expect(hardcover.products[0].listingVariantIds).toHaveLength(1);
    expect(
      (
        await getPublishedProducts(
          { ids, onSale: true, format: "Hardcover", maxPrice: "200" },
          database,
        )
      ).total,
    ).toBe(0);
    const current = await getProductDraft(
      fixture.sessionId,
      saved.id,
      database,
    );
    const unreduced = current.draft.variants.find(
      (variant) => variant.edition === "Unreduced option",
    )!;
    await adjustInventory(
      fixture.sessionId,
      {
        variantId: unreduced.id,
        delta: 4,
        reason: "restock",
        note: "Unreduced integration stock",
        submissionKey: randomUUID(),
      },
      database,
    );
    expect(
      (
        await getPublishedProducts(
          { ids, onSale: true, inStock: true },
          database,
        )
      ).total,
    ).toBe(0);
    const reduced = current.draft.variants.find(
      (variant) => variant.edition === "Reduced hardcover",
    )!;
    await adjustInventory(
      fixture.sessionId,
      {
        variantId: reduced.id,
        delta: 2,
        reason: "restock",
        note: "Sale integration stock",
        submissionKey: randomUUID(),
      },
      database,
    );
    expect(
      (
        await getPublishedProducts(
          { ids, onSale: true, inStock: true },
          database,
        )
      ).total,
    ).toBe(1);
    const edited = await saveProductDraft(
      fixture.sessionId,
      {
        ...input,
        version: published.version,
        variants: input.variants.map((variant, index) => ({
          ...variant,
          id: current.draft.variants[index].id,
          compareAtPrice: null,
        })),
      },
      database,
    );
    expect(
      (await getPublishedProducts({ ids, onSale: true }, database)).total,
    ).toBe(1);
    await publishProduct(fixture.sessionId, edited, database);
    expect(
      (await getPublishedProducts({ ids, onSale: true }, database)).total,
    ).toBe(0);
    expect((await getPublishedProducts({ ids }, database)).total).toBe(1);
    await archiveProduct(
      fixture.sessionId,
      { id: edited.id, version: edited.version + 1 },
      database,
    );
    expect((await getPublishedProducts({ ids }, database)).total).toBe(0);
  });
  it("serializes concurrent save/publication with one version claim and no draft price leak", async () => {
    const fixture = await completeDraft();
    const published = await publishProduct(
      fixture.sessionId,
      fixture.saved,
      database,
    );
    const preview = await getProductDraft(
      fixture.sessionId,
      fixture.saved.id,
      database,
    );
    const beforeAudit = await database.auditLog.count({
      where: { entityId: fixture.saved.id },
    });
    const beforeRevisions = await database.publicationSnapshot.count({
      where: { productId: fixture.saved.id },
    });
    const outcomes = await Promise.allSettled([
      saveProductDraft(
        fixture.sessionId,
        {
          ...fixture.input,
          version: published.version,
          variants: [
            {
              ...fixture.input.variants[0],
              id: preview.draft.variants[0].id,
              price: "888",
              compareAtPrice: null,
            },
          ],
        },
        database,
      ),
      publishProduct(
        fixture.sessionId,
        { id: published.id, version: published.version },
        database,
      ),
    ]);
    expect(
      outcomes.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    const failure = outcomes.find((result) => result.status === "rejected");
    expect(
      failure?.status === "rejected" &&
        failure.reason instanceof Error &&
        failure.reason.message.includes("another window"),
    ).toBe(true);
    expect(
      (await getProductDraft(fixture.sessionId, fixture.saved.id, database))
        .version,
    ).toBe(published.version + 1);
    expect(
      (await getPublishedProductBySlug(fixture.input.slug, database))
        ?.variants[0].effectivePricePoisha,
    ).toBe(23999);
    expect(
      await database.auditLog.count({ where: { entityId: fixture.saved.id } }),
    ).toBe(beforeAudit + 1);
    expect(
      await database.publicationSnapshot.count({
        where: { productId: fixture.saved.id },
      }),
    ).toBe(beforeRevisions + 1);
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
      getTaxonomyDraft(
        fixture.sessionId,
        { kind: "category", id: fixture.categoryId },
        database,
      ),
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
