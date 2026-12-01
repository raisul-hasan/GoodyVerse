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
