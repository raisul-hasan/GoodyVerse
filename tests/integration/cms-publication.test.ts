import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createAssuredFixture, database } from "./setup";
import {
  saveCmsDraft,
  getCmsDraft,
  getCmsPreview,
  listCmsDrafts,
  getCmsEditorData,
  getCmsReferenceChoices,
} from "../../src/server/cms/admin";
import { setCmsPublication } from "../../src/server/cms/publication";
import {
  getPublishedContent,
  getPublishedHomepage,
  getPublishedNavigation,
  getPublishedPage,
  getPublishedStoreSettings,
} from "../../src/server/cms/public";
import type { CmsSaveInput } from "../../src/server/cms/schemas";
const identity = ({
  id,
  kind,
}: {
  id: string;
  kind: CmsSaveInput["kind"];
}) => ({ id, kind });

const pageInput = (): CmsSaveInput => ({
  kind: "page",
  version: 0,
  title: "Editorial integration fixture",
  slug: "editorial-" + randomUUID(),
  body: [{ type: "paragraph", text: "Published editorial fixture" }],
  seoTitle: null,
  seoDescription: null,
});
const homepageInput = (): CmsSaveInput => ({
  kind: "homepage",
  version: 0,
  key: "home-" + randomUUID(),
  type: "hero",
  eyebrow: "",
  title: "Homepage integration fixture",
  text: "Published hero fixture",
  body: [],
  imageMediaId: null,
  ctaLabel: "Browse",
  ctaHref: "/shop",
  secondaryCtaLabel: "",
  secondaryCtaHref: null,
  productIds: [],
  categoryIds: [],
  collectionIds: [],
  sortOrder: 0,
});
const settingsInput = (): CmsSaveInput => ({
  kind: "settings",
  key: "store",
  version: 0,
  businessName: "Integration store fixture",
  tagline: "",
  address: "",
  phone: "",
  email: "",
  hours: "",
  socialLinks: [],
});
const bannerInput = (): CmsSaveInput => ({
  kind: "banner",
  version: 0,
  placement: "announcement",
  title: "Banner integration fixture",
  text: "Published announcement fixture",
  imageMediaId: null,
  linkUrl: "/shop",
});
const menuInput = (): CmsSaveInput => ({
  kind: "navigation",
  version: 0,
  key: "header",
  name: "Header integration fixture",
  items: [
    { label: "Books", href: "/shop?type=book", parentId: null, isActive: true },
  ],
});
async function mediaFixture(actorId: string) {
  const id = randomUUID();
  await database.mediaAsset.create({
    data: {
      id,
      bucket: "goody-verse-media",
      objectKey: "assets/" + id + "/source.webp",
      alt: "CMS integration fixture image",
      width: 60,
      height: 90,
      contentType: "image/webp",
      bytes: 70,
      status: "ready",
      uploadedById: actorId,
    },
  });
  return id;
}
// Singleton navigation/settings keys are exercised in a rolled-back transaction,
// preserving every existing fixture and avoiding cross-run cleanup.
async function withSingletons(
  operation: (
    sessionId: string,
    database: typeof import("./setup").database,
  ) => Promise<void>,
) {
  const fixture = await createAssuredFixture();
  const marker = new Error("Rollback successful singleton fixture");
  try {
    await database.$transaction(
      async (transaction) => {
        // Forward real ORM delegates into this rollback-only transaction. No fake
        // records/queries, unsafe casts or untyped object cloning are involved.
        const scope = new Proxy(database, {
          get(_target, property): unknown {
            if (property === "$transaction")
              return async <T>(
                run: (client: typeof transaction) => Promise<T>,
              ) => {
                await transaction.$executeRaw`SAVEPOINT cms_test_call`;
                try {
                  const result = await run(transaction);
                  await transaction.$executeRaw`RELEASE SAVEPOINT cms_test_call`;
                  return result;
                } catch (error) {
                  await transaction.$executeRaw`ROLLBACK TO SAVEPOINT cms_test_call`;
                  await transaction.$executeRaw`RELEASE SAVEPOINT cms_test_call`;
                  throw error;
                }
              };
            const delegate: unknown = Reflect.get(transaction, property);
            return delegate;
          },
        });
        const existing = await transaction.setting.findUnique({
          where: { key: "store" },
          include: { createdBy: { select: { email: true } } },
        });
        const menu = await transaction.navigationMenu.findUnique({
          where: { key: "header" },
          include: { createdBy: { select: { email: true } } },
        });
        // Isolate retained browser fixtures only within this rollback transaction.
        // Their original keys, state and content are restored with the transaction.
        if (existing) {
          if (!existing.createdBy.email?.endsWith("@test.invalid"))
            throw new Error("Refusing a non-fixture singleton.");
          await transaction.setting.update({
            where: { id: existing.id },
            data: { key: "retained-" + randomUUID(), status: "archived" },
          });
        }
        if (menu) {
          if (!menu.createdBy.email?.endsWith("@test.invalid"))
            throw new Error("Refusing a non-fixture singleton.");
          await transaction.navigationMenu.update({
            where: { id: menu.id },
            data: { key: "retained-" + randomUUID(), status: "archived" },
          });
        }
        await operation(fixture.session.id, scope);
        throw marker;
      },
      { timeout: 20000 },
    );
  } catch (error) {
    if (error !== marker) throw error;
  }
}
describe("guarded CMS publication", () => {
  it("keeps editorial title, URL, body and SEO private until republication, then archives", async () => {
    const fixture = await createAssuredFixture();
    const input = pageInput();
    const saved = await saveCmsDraft(fixture.session.id, input, database);
    const editor = await getCmsEditorData(
      fixture.session.id,
      { kind: "page", id: saved.id },
      database,
    );
    expect(editor.initial?.id).toBe(saved.id);
    expect(
      editor.media.every(
        (item) => !("objectKey" in item) && !("bucket" in item),
      ),
    ).toBe(true);
    expect(
      (
        await getCmsReferenceChoices(
          fixture.session.id,
          { resource: "product", ids: [fixture.product.id] },
          database,
        )
      )[0]?.id,
    ).toBe(fixture.product.id);
    expect(input.kind).toBe("page");
    if (input.kind !== "page") throw new Error("Fixture kind");
    expect(await getPublishedPage(input.slug!, database)).toBeNull();
    expect(
      (await getCmsPreview(fixture.session.id, identity(saved), database)).draft
        .kind,
    ).toBe("page");
    const published = await setCmsPublication(
      fixture.session.id,
      { ...saved, operation: "publish" },
      database,
    );
    expect((await getPublishedPage(input.slug!, database))?.title).toBe(
      input.title,
    );
    const changedInput = {
      ...input,
      ...published,
      title: "Private editorial edit",
      slug: "changed-" + randomUUID(),
      seoTitle: "Private SEO edit",
    };
    const changed = await saveCmsDraft(
      fixture.session.id,
      changedInput,
      database,
    );
    expect((await getPublishedPage(input.slug!, database))?.title).toBe(
      input.title,
    );
    expect(await getPublishedPage(changedInput.slug, database)).toBeNull();
    expect(
      (await getCmsDraft(fixture.session.id, identity(changed), database))
        .version,
    ).toBe(changed.version);
    const republished = await setCmsPublication(
      fixture.session.id,
      { ...changed, operation: "publish" },
      database,
    );
    expect(await getPublishedPage(input.slug!, database)).toBeNull();
    expect(
      (await getPublishedPage(changedInput.slug, database))?.seoTitle,
    ).toBe("Private SEO edit");
    await setCmsPublication(
      fixture.session.id,
      { ...republished, operation: "archive" },
      database,
    );
    expect(await getPublishedPage(changedInput.slug, database)).toBeNull();
    expect(
      await database.publicationSnapshot.count({ where: { pageId: saved.id } }),
    ).toBe(4);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(5);
  });
  it("reads legacy homepage revisions unchanged and publishes new eyebrow/secondary action fields through guarded revisions", async () => {
    const fixture = await createAssuredFixture();
    const base = homepageInput();
    if (base.kind !== "homepage") throw new Error("Fixture kind");
    const {
      version,
      eyebrow,
      secondaryCtaLabel,
      secondaryCtaHref,
      ...oldFields
    } = base;
    void version;
    void eyebrow;
    void secondaryCtaLabel;
    void secondaryCtaHref;
    const row = await database.homepageSection.create({
      data: {
        key: base.key,
        type: "hero",
        version: 1,
        createdById: fixture.actor.id,
        updatedById: fixture.actor.id,
      },
    });
    const legacy = { ...oldFields, schema: 1, id: row.id, media: [] };
    const snapshot = await database.publicationSnapshot.create({
      data: {
        homepageSectionId: row.id,
        createdById: fixture.actor.id,
        revision: 1,
        data: legacy,
      },
    });
    const identity = { kind: "homepage", id: row.id };
    const loaded = await getCmsDraft(fixture.session.id, identity, database);
    expect(loaded.draft.kind === "homepage" && loaded.draft.eyebrow).toBe("");
    expect(
      loaded.draft.kind === "homepage" && loaded.draft.secondaryCtaHref,
    ).toBeNull();
    const saved = await saveCmsDraft(
      fixture.session.id,
      {
        ...base,
        id: row.id,
        version: 1,
        eyebrow: "Private eyebrow",
        secondaryCtaLabel: "Explore collections",
        secondaryCtaHref: "/collections",
      },
      database,
    );
    expect(
      (await getPublishedHomepage(database)).some((item) => item.id === row.id),
    ).toBe(false);
    const preview = await getCmsPreview(fixture.session.id, identity, database);
    expect(
      preview.draft.kind === "homepage" && preview.draft.secondaryCtaHref,
    ).toBe("/collections");
    const published = await setCmsPublication(
      fixture.session.id,
      { ...saved, operation: "publish" },
      database,
    );
    const live = (await getPublishedHomepage(database)).find(
      (item) => item.id === row.id,
    );
    expect(live?.eyebrow).toBe("Private eyebrow");
    expect(live?.secondaryCtaLabel).toBe("Explore collections");
    expect(
      (
        await database.publicationSnapshot.findUniqueOrThrow({
          where: { id: snapshot.id },
        })
      ).data,
    ).toEqual(legacy);
    const edited = await saveCmsDraft(
      fixture.session.id,
      {
        ...base,
        id: row.id,
        version: published.version,
        eyebrow: "New private eyebrow",
        secondaryCtaLabel: "Private link",
        secondaryCtaHref: "/shop",
      },
      database,
    );
    expect(
      (await getPublishedHomepage(database)).find((item) => item.id === row.id)
        ?.secondaryCtaHref,
    ).toBe("/collections");
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "staff" },
    });
    await expect(
      setCmsPublication(
        fixture.session.id,
        { ...edited, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("You do not have permission to perform this action.");
  });
  it("rejects an unpaired secondary action without adding a publication revision or audit", async () => {
    const fixture = await createAssuredFixture();
    for (const secondary of [
      { secondaryCtaLabel: "Explore", secondaryCtaHref: null },
      { secondaryCtaLabel: "", secondaryCtaHref: "/collections" },
    ]) {
      const saved = await saveCmsDraft(
        fixture.session.id,
        { ...homepageInput(), ...secondary },
        database,
      );
      const audits = await database.auditLog.count({
        where: { entityId: saved.id },
      });
      await expect(
        setCmsPublication(
          fixture.session.id,
          { ...saved, operation: "publish" },
          database,
        ),
      ).rejects.toThrow("secondary button label");
      expect(
        await database.publicationSnapshot.count({
          where: { homepageSectionId: saved.id },
        }),
      ).toBe(1);
      expect(
        await database.auditLog.count({ where: { entityId: saved.id } }),
      ).toBe(audits);
    }
  });
  it("freezes homepage ordering and cover/body metadata while edits remain private", async () => {
    const fixture = await createAssuredFixture();
    const image = await mediaFixture(fixture.actor.id);
    const base = homepageInput();
    if (base.kind !== "homepage") throw new Error("Fixture kind");
    const input = {
      ...base,
      imageMediaId: image,
      body: [
        {
          type: "image" as const,
          mediaAssetId: image,
          caption: "Saved image caption",
        },
      ],
      sortOrder: 3,
    };
    const saved = await saveCmsDraft(fixture.session.id, input, database);
    const published = await setCmsPublication(
      fixture.session.id,
      { ...saved, operation: "publish" },
      database,
    );
    await database.mediaAsset.update({
      where: { id: image },
      data: { alt: "Private CMS image edit", focalY: 100 },
    });
    const changed = await saveCmsDraft(
      fixture.session.id,
      { ...input, ...published, title: "Private hero edit", sortOrder: 99 },
      database,
    );
    const live = (await getPublishedHomepage(database)).find(
      (item) => item.id === saved.id,
    );
    expect(live?.title).toBe(input.title);
    expect(live?.sortOrder).toBe(3);
    expect(live?.media[0].alt).toBe("CMS integration fixture image");
    expect(live?.media[0].focalY).toBe(50);
    await setCmsPublication(
      fixture.session.id,
      { ...changed, operation: "publish" },
      database,
    );
    const updated = (await getPublishedHomepage(database)).find(
      (item) => item.id === saved.id,
    );
    expect(updated?.title).toBe("Private hero edit");
    expect(updated?.sortOrder).toBe(99);
    expect(updated?.media[0].alt).toBe("Private CMS image edit");
    expect(
      await database.mediaUsage.count({ where: { mediaAssetId: image } }),
    ).toBe(4);
  });
  it("rejects reserved URLs, unsafe links, incomplete publication, forged roles and missing references atomically", async () => {
    const fixture = await createAssuredFixture();
    const input = pageInput();
    await expect(
      saveCmsDraft(fixture.session.id, { ...input, slug: "shop" }, database),
    ).rejects.toThrow("reserved");
    await expect(
      saveCmsDraft(fixture.session.id, { ...input, role: "admin" }, database),
    ).rejects.toThrow();
    await expect(
      saveCmsDraft(
        fixture.session.id,
        { ...homepageInput(), productIds: [randomUUID()] },
        database,
      ),
    ).rejects.toThrow("current catalog");
    await expect(
      saveCmsDraft(
        fixture.session.id,
        { ...bannerInput(), linkUrl: "javascript:alert(1)" },
        database,
      ),
    ).rejects.toThrow();
    await expect(
      saveCmsDraft(
        fixture.session.id,
        { ...bannerInput(), imageMediaId: randomUUID() },
        database,
      ),
    ).rejects.toThrow("ready images");
    const incomplete = await saveCmsDraft(
      fixture.session.id,
      { ...input, title: "", body: [] },
      database,
    );
    await expect(
      setCmsPublication(
        fixture.session.id,
        { ...incomplete, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("title");
    expect(
      await database.publicationSnapshot.count({
        where: { pageId: incomplete.id },
      }),
    ).toBe(1);
    expect(
      await database.auditLog.count({ where: { entityId: incomplete.id } }),
    ).toBe(1);
    const hero = await saveCmsDraft(
      fixture.session.id,
      { ...homepageInput(), ctaHref: null },
      database,
    );
    await expect(
      setCmsPublication(
        fixture.session.id,
        { ...hero, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("button label");
    const withDraftProduct = await saveCmsDraft(
      fixture.session.id,
      { ...homepageInput(), productIds: [fixture.product.id] },
      database,
    );
    await expect(
      setCmsPublication(
        fixture.session.id,
        { ...withDraftProduct, operation: "publish" },
        database,
      ),
    ).rejects.toThrow("Publish every selected");
    await expect(
      saveCmsDraft(
        fixture.session.id,
        { ...homepageInput(), ...hero, key: "new-key" },
        database,
      ),
    ).rejects.toThrow("existing content key");
  });
  it("publishes banners explicitly and rejects stale concurrent CMS saves", async () => {
    const fixture = await createAssuredFixture();
    const input = bannerInput();
    const saved = await saveCmsDraft(fixture.session.id, input, database);
    const concurrent = await Promise.allSettled([
      saveCmsDraft(
        fixture.session.id,
        { ...input, ...saved, title: "Edit A" },
        database,
      ),
      saveCmsDraft(
        fixture.session.id,
        { ...input, ...saved, title: "Edit B" },
        database,
      ),
    ]);
    expect(
      concurrent.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    const current = await getCmsDraft(
      fixture.session.id,
      identity(saved),
      database,
    );
    expect(
      (await getPublishedContent("banner", database)).some(
        (item) => item.id === saved.id,
      ),
    ).toBe(false);
    const published = await setCmsPublication(
      fixture.session.id,
      { ...saved, version: current.version, operation: "publish" },
      database,
    );
    expect(
      (await getPublishedContent("banner", database)).some(
        (item) => item.id === saved.id,
      ),
    ).toBe(true);
    await setCmsPublication(
      fixture.session.id,
      { ...published, operation: "archive" },
      database,
    );
    expect(
      (await getPublishedContent("banner", database)).some(
        (item) => item.id === saved.id,
      ),
    ).toBe(false);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(4);
  });
  it("publishes safe nested navigation with saved identities, history and ancestor visibility", async () => {
    await withSingletons(async (sessionId, scoped) => {
      const base = menuInput();
      if (base.kind !== "navigation") throw new Error("Fixture kind");
      const saved = await saveCmsDraft(sessionId, base, scoped);
      const initial = await getCmsDraft(sessionId, identity(saved), scoped);
      if (initial.draft.kind !== "navigation") throw new Error("Fixture kind");
      const parent = initial.draft.items[0];
      const nested = await saveCmsDraft(
        sessionId,
        {
          ...base,
          ...saved,
          items: [
            parent,
            {
              label: "Poetry",
              href: "/shop?q=poetry",
              parentId: parent.id,
              isActive: true,
            },
          ],
        },
        scoped,
      );
      const published = await setCmsPublication(
        sessionId,
        { ...nested, operation: "publish" },
        scoped,
      );
      expect(
        (await getPublishedNavigation("header", scoped))?.items.map(
          (item) => item.label,
        ),
      ).toEqual(["Books", "Poetry"]);
      const current = await getCmsDraft(sessionId, identity(published), scoped);
      if (current.draft.kind !== "navigation") throw new Error("Fixture kind");
      const child = current.draft.items[1];
      await expect(
        saveCmsDraft(
          sessionId,
          {
            ...base,
            ...published,
            items: [{ ...parent, parentId: child.id }, child],
          },
          scoped,
        ),
      ).rejects.toThrow("cycle");
      await expect(
        saveCmsDraft(
          sessionId,
          { ...base, ...published, items: [{ ...child, id: randomUUID() }] },
          scoped,
        ),
      ).rejects.toThrow("different menu");
      const hidden = await saveCmsDraft(
        sessionId,
        {
          ...base,
          ...published,
          items: [{ ...parent, isActive: false }, child],
        },
        scoped,
      );
      expect(
        (await getPublishedNavigation("header", scoped))?.items,
      ).toHaveLength(2);
      const hiddenPublished = await setCmsPublication(
        sessionId,
        { ...hidden, operation: "publish" },
        scoped,
      );
      expect((await getPublishedNavigation("header", scoped))?.items).toEqual(
        [],
      );
      const removed = await saveCmsDraft(
        sessionId,
        { ...base, ...hiddenPublished, items: [] },
        scoped,
      );
      await setCmsPublication(
        sessionId,
        { ...removed, operation: "publish" },
        scoped,
      );
      expect(
        await scoped.navigationItem.count({ where: { menuId: saved.id } }),
      ).toBe(2);
    });
  });
  it("keeps public store settings explicit, isolated and free of operational guesses", async () => {
    await withSingletons(async (sessionId, scoped) => {
      const base = settingsInput();
      if (base.kind !== "settings") throw new Error("Fixture kind");
      const saved = await saveCmsDraft(sessionId, base, scoped);
      expect(await getPublishedStoreSettings(scoped)).toBeNull();
      const published = await setCmsPublication(
        sessionId,
        { ...saved, operation: "publish" },
        scoped,
      );
      expect((await getPublishedStoreSettings(scoped))?.address).toBe("");
      expect((await getPublishedStoreSettings(scoped))?.socialLinks).toEqual(
        [],
      );
      const changed = await saveCmsDraft(
        sessionId,
        {
          ...base,
          ...published,
          businessName: "Private business edit",
          address: "Private address edit",
        },
        scoped,
      );
      expect((await getPublishedStoreSettings(scoped))?.businessName).toBe(
        base.businessName,
      );
      await setCmsPublication(
        sessionId,
        { ...changed, operation: "publish" },
        scoped,
      );
      expect((await getPublishedStoreSettings(scoped))?.businessName).toBe(
        "Private business edit",
      );
      await expect(
        saveCmsDraft(
          sessionId,
          {
            ...base,
            ...changed,
            version: changed.version + 1,
            socialLinks: [
              { label: "Unsafe", href: "https://unapproved.invalid" },
            ],
          },
          scoped,
        ),
      ).rejects.toThrow();
    });
  });
  it("denies every CMS/settings entry point after role, factor or session revocation", async () => {
    const denial = "You do not have permission to perform this action.";
    const fixture = await createAssuredFixture();
    const input = pageInput();
    const saved = await saveCmsDraft(fixture.session.id, input, database);
    for (const role of ["staff", "customer"] as const) {
      await database.user.update({
        where: { id: fixture.actor.id },
        data: { role },
      });
      for (const kind of [
        "homepage",
        "page",
        "navigation",
        "settings",
        "banner",
      ] as const) {
        await expect(
          listCmsDrafts(fixture.session.id, { kind }, database),
        ).rejects.toThrow(denial);
        await expect(
          getCmsEditorData(fixture.session.id, { kind }, database),
        ).rejects.toThrow(denial);
        await expect(
          getCmsDraft(fixture.session.id, { kind, id: saved.id }, database),
        ).rejects.toThrow(denial);
        await expect(
          getCmsPreview(fixture.session.id, { kind, id: saved.id }, database),
        ).rejects.toThrow(denial);
        await expect(
          setCmsPublication(
            fixture.session.id,
            { kind, id: saved.id, version: 1, operation: "archive" },
            database,
          ),
        ).rejects.toThrow(denial);
      }
      for (const value of [
        input,
        homepageInput(),
        menuInput(),
        settingsInput(),
        bannerInput(),
      ])
        await expect(
          saveCmsDraft(fixture.session.id, value, database),
        ).rejects.toThrow(denial);
      for (const resource of ["product", "category", "collection"] as const)
        await expect(
          getCmsReferenceChoices(fixture.session.id, { resource }, database),
        ).rejects.toThrow(denial);
    }
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "admin", twoFactorEnabled: false },
    });
    await expect(
      getCmsPreview(fixture.session.id, identity(saved), database),
    ).rejects.toThrow(denial);
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { twoFactorEnabled: true },
    });
    await database.session.update({
      where: { id: fixture.session.id },
      data: { expiresAt: new Date(0) },
    });
    await expect(
      saveCmsDraft(fixture.session.id, { ...input, ...saved }, database),
    ).rejects.toThrow(denial);
    expect(
      await database.auditLog.count({ where: { entityId: saved.id } }),
    ).toBe(1);
  });
});
