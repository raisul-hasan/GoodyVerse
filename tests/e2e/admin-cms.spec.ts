import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { fixtureImage } from "../helpers/media";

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
  await expect(preview.getByText(copy, { exact: true })).toBeVisible();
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
    await expect(publicPage.getByText(copy, { exact: true })).toBeVisible();
    await expect(publicPage).toHaveTitle(seo);
    await expect(
      publicPage.getByText("CMS browser fixture image caption.", {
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
    await page.getByRole("link", { name: "Pages", exact: true }).click();
    await page
      .getByRole("dialog", {
        name: "Leave unsaved content changes?",
        exact: true,
      })
      .getByRole("button", { name: "Stay and edit", exact: true })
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
    await expect(publicPage.getByText(copy, { exact: true })).toBeVisible();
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
      publicPage.getByText("Private changed CMS paragraph " + run, {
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
