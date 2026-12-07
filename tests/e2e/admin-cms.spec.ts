import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { fixtureImage } from "../helpers/media";
import { getCmsDraft, saveCmsDraft } from "../../src/server/cms/admin";

async function saveContent(page: Page) {
  const prior = new URL(page.url());
  const status = page.getByText(/^Status: .*Saved version: \d+$/);
  const before = /Saved version: (\d+)/.exec(await status.innerText());
  if (!before) throw new Error("CMS saved version is unavailable.");
  await page
    .getByRole("button", { name: "Save content draft", exact: true })
    .click();
  if (
    prior.pathname === "/admin/content/homepage" &&
    !prior.searchParams.has("edit")
  )
    await expect(page).toHaveURL(/kind=(homepage|banner)&edit=[0-9a-f-]{36}$/);
  if (
    prior.pathname === "/admin/content/navigation" &&
    !prior.searchParams.has("edit")
  )
    await expect(page).toHaveURL(/edit=[0-9a-f-]{36}$/);
  await expect(status).toContainText(
    "Saved version: " + (Number(before[1]) + 1),
  );
  await expect(
    page.getByRole("button", { name: "Publish content", exact: true }),
  ).toBeEnabled();
}
async function publishContent(page: Page) {
  await page
    .getByRole("button", { name: "Publish content", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Publish this saved content?", exact: true })
    .getByRole("button", { name: "Confirm publish", exact: true })
    .click();
  await expect(
    page.getByText("Content published.", { exact: true }),
  ).toBeVisible();
}
async function archiveContent(page: Page) {
  await page
    .getByRole("button", { name: "Archive content", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Archive this content?", exact: true })
    .getByRole("button", { name: "Confirm archive", exact: true })
    .click();
  await expect(
    page.getByText("Content archived.", { exact: true }),
  ).toBeVisible();
}

test("homepage image, copy and announcement remain private until publication and update without a deployment", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const run = randomUUID();
  const title = "Browser homepage fixture " + run;
  const eyebrow = "Browser eyebrow fixture " + run;
  const secondary = "Explore fixture collections " + run;
  const alt = "Browser hero fixture " + run;
  await page.goto("/admin/content/homepage");
  await page
    .getByLabel("Section key", { exact: true })
    .fill("browser-home-" + run);
  await page.getByLabel("Content title", { exact: true }).fill(title);
  await page.getByLabel("Section eyebrow", { exact: true }).fill(eyebrow);
  await page
    .getByLabel("Secondary button label", { exact: true })
    .fill(secondary);
  await page
    .getByLabel("Secondary button destination", { exact: true })
    .fill("/collections");
  await page
    .getByLabel("Content summary", { exact: true })
    .fill("Published homepage copy " + run);
  await page.getByLabel("Section sort order", { exact: true }).fill("4");
  await page
    .getByLabel("Button label", { exact: true })
    .fill("Fixture browse " + run);
  await page.getByLabel("Button destination", { exact: true }).fill("/shop");
  await page
    .getByRole("button", { name: "Choose section image", exact: true })
    .click();
  const picker = page.getByRole("dialog", {
    name: "Choose a section image",
    exact: true,
  });
  await picker.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "hero-fixture.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await picker.getByLabel("Alt text", { exact: true }).fill(alt);
  await picker
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(picker).not.toBeVisible();
  await saveContent(page);
  await expect(page).toHaveURL(/kind=homepage&edit=[0-9a-f-]{36}$/);
  const heroUrl = page.url();
  const previewOpened = page.waitForEvent("popup");
  await page
    .getByRole("link", { name: "Preview saved content", exact: true })
    .click();
  const preview = await previewOpened;
  await expect(preview.getByText(eyebrow, { exact: true })).toBeVisible();
  await expect(
    preview.getByRole("link", { name: secondary, exact: true }),
  ).toHaveAttribute("href", "/collections");
  await preview.close();
  const visitor = await browser.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
    viewport: page.viewportSize() ?? undefined,
  });
  try {
    const publicPage = await visitor.newPage();
    const errors: string[] = [];
    publicPage.on("pageerror", (error) => errors.push(error.message));
    publicPage.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await publicPage.goto("/");
    await expect(publicPage.getByRole("main")).toHaveCount(1);
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toHaveCount(0);
    await publishContent(page);
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("main").getByText(eyebrow, { exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("link", { name: secondary, exact: true }),
    ).toHaveAttribute("href", "/collections");
    await publicPage
      .getByRole("img", { name: alt, exact: true })
      .scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        publicPage
          .getByRole("img", { name: alt, exact: true })
          .evaluate(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ),
      )
      .toBe(true);
    // Diagnostic artifacts only: Firefox/WebKit screenshot preparation injects an unnonced style.
    if (publicPage.context().browser()?.browserType().name() === "chromium") {
      await publicPage.screenshot({
        caret: "initial",
        path:
          ".local/visual/home-" +
          (page.viewportSize()?.width ?? 1280) +
          "-" +
          run +
          ".png",
        fullPage: true,
      });
    }
    await page
      .getByLabel("Content summary", { exact: true })
      .fill("Private homepage revision " + run);
    await saveContent(page);
    await publicPage.reload();
    await expect(
      publicPage
        .getByRole("main")
        .getByText("Published homepage copy " + run, { exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByText("Private homepage revision " + run, { exact: true }),
    ).toHaveCount(0);
    await publishContent(page);
    await publicPage.reload();
    await expect(
      publicPage
        .getByRole("main")
        .getByText("Private homepage revision " + run, { exact: true }),
    ).toBeVisible();
    await page.goto("/admin/content/homepage?kind=banner");
    const banner = "Browser announcement fixture " + run;
    await page.getByLabel("Content title", { exact: true }).fill(banner);
    await page
      .getByLabel("Content summary", { exact: true })
      .fill("Fixture announcement copy");
    await saveContent(page);
    await publicPage.reload();
    await expect(publicPage.getByText(banner, { exact: false })).toHaveCount(0);
    await publishContent(page);
    await publicPage.reload();
    await expect(
      publicPage.getByRole("complementary").filter({ hasText: banner }),
    ).toBeVisible();
    await archiveContent(page);
    await publicPage.reload();
    await expect(
      publicPage.getByRole("complementary").filter({ hasText: banner }),
    ).toHaveCount(0);
    await page.goto(heroUrl);
    await archiveContent(page);
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toHaveCount(0);
    expect(
      await publicPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await visitor.close();
  }
});

test("published menus and confirmed contact settings propagate from guarded forms", async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const database = browserTestDatabase();
  const run = randomUUID();
  // Only this singleton UI workflow is serialized; production locks/permissions are unchanged.
  await database.$transaction(
    async (transaction) => {
      await transaction.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(71423, 904)`;
      const visitor = await browser.newContext({
        baseURL: "https://127.0.0.1:3100",
        ignoreHTTPSErrors: true,
        viewport: page.viewportSize() ?? undefined,
      });
      try {
        const publicPage = await visitor.newPage();
        for (const location of ["header", "mobile", "footer"] as const) {
          const existing = await database.navigationMenu.findUnique({
            where: { key: location },
            include: { createdBy: { select: { email: true } } },
          });
          if (existing && !existing.createdBy.email?.endsWith("@test.invalid"))
            throw new Error("Singleton test refuses non-fixture menus.");
          if (existing) {
            // Replace only the isolated fixture's draft membership. Retain all
            // item identities, immutable revisions and the selected public version.
            const session = await database.session.findFirstOrThrow({
              where: { userId: account.id, expiresAt: { gt: new Date() } },
              orderBy: { createdAt: "desc" },
              select: { id: true },
            });
            const state = await getCmsDraft(
              session.id,
              { kind: "navigation", id: existing.id },
              database,
            );
            if (state.draft.kind !== "navigation")
              throw new Error("Unexpected singleton fixture kind.");
            const [itemsBefore, snapshotsBefore, revisionsBefore] =
              await Promise.all([
                database.navigationItem.findMany({
                  where: { menuId: existing.id },
                  orderBy: { id: "asc" },
                  select: { id: true },
                }),
                database.publicationSnapshot.findMany({
                  where: { navigationMenuId: existing.id },
                  select: { id: true },
                }),
                database.contentRevision.findMany({
                  where: { snapshot: { navigationMenuId: existing.id } },
                  select: { id: true },
                }),
              ]);
            const { schema, media, ...draft } = state.draft;
            void schema;
            void media;
            await saveCmsDraft(
              session.id,
              { ...draft, version: state.version, items: [] },
              database,
            );
            const prepared = await database.navigationMenu.findUniqueOrThrow({
              where: { id: existing.id },
              include: { snapshots: { select: { id: true } } },
            });
            expect(prepared.publishedSnapshotId).toBe(
              existing.publishedSnapshotId,
            );
            expect(prepared.status).toBe(
              existing.status === "archived" ? "draft" : existing.status,
            );
            expect(prepared.publishedAt).toEqual(existing.publishedAt);
            expect(prepared.version).toBe(state.version + 1);
            expect(
              await database.navigationItem.findMany({
                where: { menuId: existing.id },
                orderBy: { id: "asc" },
                select: { id: true },
              }),
            ).toEqual(itemsBefore);
            expect(
              await database.navigationItem.count({
                where: { menuId: existing.id, isActive: true },
              }),
            ).toBe(0);
            expect(prepared.snapshots).toHaveLength(snapshotsBefore.length + 1);
            expect(prepared.snapshots).toEqual(
              expect.arrayContaining(snapshotsBefore),
            );
            const revisionsAfter = await database.contentRevision.findMany({
              where: { snapshot: { navigationMenuId: existing.id } },
              select: { id: true },
            });
            expect(revisionsAfter).toHaveLength(revisionsBefore.length + 1);
            expect(revisionsAfter).toEqual(
              expect.arrayContaining(revisionsBefore),
            );
            expect(
              await database.auditLog.count({
                where: {
                  actorId: account.id,
                  action: "cms.write",
                  entity: "navigation_menu",
                  entityId: existing.id,
                  after: { path: ["version"], equals: state.version + 1 },
                },
              }),
            ).toBe(1);
          }
          await page.goto(
            existing
              ? "/admin/content/navigation?edit=" + existing.id
              : "/admin/content/navigation?new=1",
          );
          if (!existing)
            await page
              .getByLabel("Menu location", { exact: true })
              .selectOption(location);
          await page
            .getByLabel("Menu name", { exact: true })
            .fill("Browser " + location + " fixture");
          await page
            .getByRole("button", { name: "Add menu link", exact: true })
            .click();
          const group = page
            .getByRole("group", { name: /^Menu link \d+$/ })
            .last();
          const label = "Fixture " + location + " " + run;
          await group.getByLabel("Link label", { exact: true }).fill(label);
          await group
            .getByLabel("Link destination", { exact: true })
            .fill("/shop");
          await saveContent(page);
          await publicPage.goto("/");
          await expect(
            publicPage.getByRole("link", { name: label, exact: true }),
          ).toHaveCount(0);
          await publishContent(page);
          await publicPage.reload();
          if (
            location === "mobile" &&
            (publicPage.viewportSize()?.width ?? 1280) < 1024
          ) {
            await publicPage
              .getByRole("button", { name: "Menu", exact: true })
              .click();
            await expect(
              publicPage
                .getByRole("dialog", { name: "Shop menu", exact: true })
                .getByRole("link", { name: label, exact: true }),
            ).toBeVisible();
            await publicPage.keyboard.press("Escape");
          } else if (
            location === "footer" ||
            (location === "header" &&
              (publicPage.viewportSize()?.width ?? 1280) >= 1024)
          ) {
            await expect(
              publicPage
                .getByRole("link", { name: label, exact: true })
                .first(),
            ).toBeVisible();
          }
          await archiveContent(page);
        }
        const store = await database.setting.findUnique({
          where: { key: "store" },
          include: { createdBy: { select: { email: true } } },
        });
        if (store && !store.createdBy.email?.endsWith("@test.invalid"))
          throw new Error("Singleton test refuses non-fixture settings.");
        await page.goto("/admin/settings");
        await page
          .getByLabel("Public business name", { exact: true })
          .fill("Goody Verse");
        await page
          .getByLabel("Public tagline", { exact: true })
          .fill("Browser store fixture " + run);
        await page
          .getByLabel("Public email", { exact: true })
          .fill(run + "@test.invalid");
        await page
          .getByLabel("Public opening hours", { exact: true })
          .fill("Test fixture hours only");
        await saveContent(page);
        await publicPage.goto("/");
        await expect(publicPage.getByRole("contentinfo")).not.toContainText(
          run + "@test.invalid",
        );
        await publishContent(page);
        await publicPage.reload();
        await expect(publicPage.getByRole("contentinfo")).toContainText(
          run + "@test.invalid",
        );
        await page
          .getByLabel("Public tagline", { exact: true })
          .fill("Private store revision " + run);
        await saveContent(page);
        await publicPage.reload();
        await expect(publicPage.getByRole("contentinfo")).toContainText(
          "Browser store fixture " + run,
        );
        await publishContent(page);
        await publicPage.reload();
        await expect(publicPage.getByRole("contentinfo")).toContainText(
          "Private store revision " + run,
        );
        expect(
          await publicPage.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await archiveContent(page);
      } finally {
        await visitor.close();
      }
    },
    { timeout: 120_000, maxWait: 120_000 },
  );
});

test("administrator creates, previews, publishes, revises and archives an editorial page through CMS forms", async ({
  page,
  browser,
  playwright,
}) => {
  test.setTimeout(90_000);
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const run = randomUUID();
  const title = "CMS browser fixture page " + run;
  const slug = "cms-page-" + run;
  const copy = "Published browser editorial paragraph " + run;
  const alt = "CMS browser fixture image " + run;
  const seo = "CMS browser fixture SEO " + run;
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(error.message.replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]")),
  );
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(message.text().replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]"));
  });
  await page.goto("/admin/content/pages");
  await page.getByRole("link", { name: "Add page", exact: true }).click();
  await page.getByLabel("Content title", { exact: true }).fill(title);
  await page.getByLabel("Page URL slug", { exact: true }).fill(slug);
  await page.getByLabel("SEO title", { exact: true }).fill(seo);
  await page
    .getByLabel("SEO description", { exact: true })
    .fill("Browser fixture description.");
  await page
    .getByRole("button", { name: "Add paragraph", exact: true })
    .click();
  await page.getByLabel("Paragraph text", { exact: true }).fill(copy);
  await page
    .getByRole("button", { name: "Save content draft", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/content\/pages\/[0-9a-f-]{36}$/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  const imagePicker = page.getByRole("dialog", {
    name: "Choose a content image",
    exact: true,
  });
  await imagePicker.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "cms-fixture.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await imagePicker.getByLabel("Alt text", { exact: true }).fill(alt);
  await imagePicker
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(imagePicker).not.toBeVisible();
  await page
    .getByLabel("Image block caption", { exact: true })
    .fill("CMS browser fixture image caption.");
  await page
    .getByRole("button", { name: "Save content draft", exact: true })
    .click();
  await expect(
    page.getByText("Content draft saved. The public version is unchanged.", {
      exact: true,
    }),
  ).toBeVisible();
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("link", { name: "Preview saved content", exact: true })
    .click();
  const preview = await popup;
  await expect(
    preview.getByText("Private saved content preview", { exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByRole("main").getByText(copy, { exact: true }),
  ).toBeVisible();
  await preview
    .getByRole("main")
    .getByRole("img", { name: alt, exact: true })
    .scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      preview
        .getByRole("img", { name: alt, exact: true })
        .evaluate(
          (element) =>
            element instanceof HTMLImageElement &&
            element.complete &&
            element.naturalWidth > 0,
        ),
    )
    .toBe(true);
  await preview.close();
  const guest = await playwright.request.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
  });
  const visitor = await browser.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
    viewport: page.viewportSize() ?? undefined,
  });
  try {
    const denied = await guest.get("/admin/content/preview/page/" + id, {
      maxRedirects: 0,
    });
    expect([303, 307].includes(denied.status())).toBe(true);
    expect((await denied.text()).includes(title)).toBe(false);
    expect((await (await guest.get("/" + slug)).text()).includes(copy)).toBe(
      false,
    );
    await page
      .getByRole("button", { name: "Publish content", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Publish this saved content?", exact: true })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.getByText("Content published.", { exact: true }),
    ).toBeVisible();
    const publicPage = await visitor.newPage();
    await publicPage.goto("/" + slug);
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("main").getByText(copy, { exact: true }),
    ).toBeVisible();
    await expect(publicPage).toHaveTitle(seo);
    await expect(
      publicPage
        .getByRole("main")
        .getByText("CMS browser fixture image caption.", {
          exact: true,
        }),
    ).toBeVisible();
    await page
      .getByLabel("Content title", { exact: true })
      .fill(title + " edited");
    await page
      .getByLabel("Paragraph text", { exact: true })
      .fill("Private changed CMS paragraph " + run);
    await page.getByLabel("SEO title", { exact: true }).fill(seo + " edited");
    const mobileAdmin = (page.viewportSize()?.width ?? 1280) < 1024;
    if (mobileAdmin)
      await page
        .getByRole("button", { name: "Admin menu", exact: true })
        .click();
    await page.getByRole("link", { name: "Pages", exact: true }).click();
    await page
      .getByRole("dialog", {
        name: "Leave unsaved content changes?",
        exact: true,
      })
      .getByRole("button", { name: "Stay and edit", exact: true })
      .click();
    if (mobileAdmin)
      await page
        .getByRole("button", {
          name: "Close Admin navigation",
          exact: true,
        })
        .click();
    await page
      .getByRole("button", { name: "Save content draft", exact: true })
      .click();
    await expect(
      page.getByText("Content draft saved. The public version is unchanged.", {
        exact: true,
      }),
    ).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("main").getByText(copy, { exact: true }),
    ).toBeVisible();
    await expect(publicPage).toHaveTitle(seo);
    await page
      .getByRole("button", { name: "Publish content", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Publish this saved content?", exact: true })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.getByText("Content published.", { exact: true }),
    ).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: title + " edited", exact: true }),
    ).toBeVisible();
    await expect(
      publicPage
        .getByRole("main")
        .getByText("Private changed CMS paragraph " + run, {
          exact: true,
        }),
    ).toBeVisible();
    await expect(publicPage).toHaveTitle(seo + " edited");
    expect(
      await publicPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Archive content", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Archive this content?", exact: true })
      .getByRole("button", { name: "Confirm archive", exact: true })
      .click();
    await expect(
      page.getByText("Content archived.", { exact: true }),
    ).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: "Page not found", exact: true }),
    ).toBeVisible();
    expect(
      (await browserTestDatabase().page.findUniqueOrThrow({ where: { id } }))
        .status,
    ).toBe("archived");
    expect(
      await browserTestDatabase().publicationSnapshot.count({
        where: { pageId: id },
      }),
    ).toBe(5);
    expect(errors).toEqual([]);
  } finally {
    await guest.dispose();
    await visitor.close();
  }
});
