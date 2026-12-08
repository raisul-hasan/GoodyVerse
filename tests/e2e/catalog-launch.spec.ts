import { test, expect } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import sharp from "sharp";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
} from "../helpers/accounts";

// Registered only by the explicit signed-upload catalog profile. No original test is skipped or replaced.
if (process.env.CATALOG_E2E_PROFILE === "true") {
  test.use({ trace: "off", screenshot: "off", video: "off" });
  test.afterEach(async ({ page }, info) => {
    if (info.status !== info.expectedStatus) await page.goto("about:blank");
  });
  test("catalog closes unavailable features and rejects unauthenticated internal/upload calls", async ({
    page,
  }) => {
    for (const path of [
      "/cart",
      "/favorites",
      "/checkout",
      "/sign-in",
      "/account",
      "/admin/orders",
      "/admin/commerce",
      "/admin/delivery",
      "/admin/dev/auth-mail",
    ])
      expect((await page.request.get(path)).status()).toBe(404);
    for (const path of [
      "/api/internal/request-guard",
      "/api/internal/media-cleanup",
      "/api/admin/media/prepare",
      "/api/admin/media/complete",
    ]) {
      const response = await page.request.post(path, {
        headers: { origin: "https://127.0.0.1:3100" },
        data: {},
      });
      expect([401, 403].includes(response.status())).toBe(true);
      expect(response.headers()["cache-control"]).toContain("no-store");
    }
    expect(
      (
        await page.request.put("/api/admin/media/staging/" + randomUUID(), {
          data: "untrusted",
        })
      ).status(),
    ).toBe(403);
    await page.goto("/shop");
    await expect(page.getByRole("main")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/sign-in\/admin$/);
  });
  test("signed image preparation rejects invalid types, excessive bytes, forged origins and incomplete 2FA", async ({
    page,
  }) => {
    const account = await createBrowserAdministrator();
    await passwordSignInThroughApi(page, account);
    const data = {
      requestKey: randomUUID(),
      metadata: { alt: "Technical negative fixture" },
      declaredType: "image/png",
      declaredBytes: 100,
    };
    expect(
      (
        await page.request.post("/api/admin/media/prepare", {
          headers: { origin: "https://127.0.0.1:3100" },
          data,
        })
      ).status(),
    ).toBe(403);
    await enrollThroughApi(page);
    for (const invalid of [
      { ...data, declaredBytes: 10_000_001 },
      { ...data, declaredType: "image/svg+xml" },
      { ...data, objectKey: "arbitrary" },
    ])
      expect(
        (
          await page.request.post("/api/admin/media/prepare", {
            headers: { origin: "https://127.0.0.1:3100" },
            data: invalid,
          })
        ).status(),
      ).toBe(403);
    expect(
      (
        await page.request.post("/api/admin/media/prepare", {
          headers: { origin: "https://forged.invalid" },
          data,
        })
      ).status(),
    ).toBe(403);
  });
  for (const theme of ["charcoal", "paper-pine"] as const) {
    test(`${theme}: exact 10 MB staged image saves, previews, publishes, edits and archives through admin`, async ({
      page,
      browser,
    }) => {
      test.setTimeout(90000);
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push("console-error");
      });
      page.on("pageerror", () => errors.push("page-error"));
      const visitor = await browser.newContext({
        baseURL: "https://127.0.0.1:3100",
        ignoreHTTPSErrors: true,
        viewport: page.viewportSize(),
        reducedMotion: "reduce",
      });
      try {
        const publicPage = await visitor.newPage();
        publicPage.on("console", (message) => {
          if (message.type() === "error") errors.push("console-error");
        });
        publicPage.on("pageerror", () => errors.push("page-error"));
        const account = await createBrowserAdministrator();
        await passwordSignInThroughApi(page, account);
        await enrollThroughApi(page);
        const visit = async (path: string, target = page) => {
          await target.goto(path);
          await target
            .locator("html")
            .evaluate(
              (html, value) => html.setAttribute("data-theme", value),
              theme,
            );
        };
        const expectPublicImage = async (alt: string) => {
          const image = publicPage
            .getByRole("region", { name: "Product gallery", exact: true })
            .getByRole("img", { name: alt, exact: true });
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() =>
              image.evaluate(
                (element) =>
                  element instanceof HTMLImageElement &&
                  element.complete &&
                  element.naturalWidth > 0,
              ),
            )
            .toBe(true);
        };
        const run = randomUUID().slice(0, 8),
          title = "Catalog fixture " + run,
          slug = "catalog-fixture-" + run,
          alt = "Catalog cover " + run;
        await visit("/admin/products/new");
        await page
          .getByLabel("Product type", { exact: true })
          .selectOption("stationery");
        await page
          .getByRole("button", { name: "Start draft", exact: true })
          .click();
        await expect(
          page.getByRole("heading", { name: "New product draft", exact: true }),
        ).toBeVisible();
        const editorPath = new URL(page.url()).pathname;
        await page.getByLabel("Title", { exact: true }).fill(title);
        await page.getByLabel("URL slug", { exact: true }).fill(slug);
        await page
          .getByLabel("Short summary", { exact: true })
          .fill("Technical catalog deployment fixture.");
        await page
          .getByRole("button", { name: "Add paragraph", exact: true })
          .click();
        await page
          .getByLabel("Paragraph text", { exact: true })
          .fill("Technical content entered through the guarded admin form.");
        const category = "Catalog category " + run;
        await page
          .getByRole("button", { name: "Add category", exact: true })
          .click();
        const dialog = page.getByRole("dialog", {
          name: "Add category",
          exact: true,
        });
        await dialog.getByLabel("Name", { exact: true }).fill(category);
        await dialog
          .getByLabel("URL slug", { exact: true })
          .fill("catalog-category-" + run);
        await dialog
          .getByLabel("Product type", { exact: true })
          .selectOption("stationery");
        await dialog
          .getByRole("button", { name: "Save category draft", exact: true })
          .click();
        await expect(
          dialog.getByText("Draft saved.", { exact: true }),
        ).toBeVisible();
        await dialog
          .getByRole("button", { name: "Publish category", exact: true })
          .click();
        await page
          .getByRole("dialog", { name: "Publish catalog item?", exact: true })
          .getByRole("button", { name: "Confirm publish", exact: true })
          .click();
        await expect(
          dialog.getByText("Catalog item published.", { exact: true }),
        ).toBeVisible();
        await dialog
          .getByRole("button", { name: "Close Add category", exact: true })
          .click();
        await page
          .getByLabel(category + " · published", { exact: true })
          .check();
        await page.getByRole("tab", { name: "Variants", exact: true }).click();
        await page
          .getByRole("button", { name: "Add variant", exact: true })
          .click();
        const variant = page.getByRole("group", {
          name: "Variant 1",
          exact: true,
        });
        await variant.getByLabel("SKU", { exact: true }).fill("CATALOG-" + run);
        await variant.getByLabel("Price (Tk)", { exact: true }).fill("250");
        await page
          .getByRole("button", { name: "Save draft", exact: true })
          .click();
        await expect(
          page.getByText("Draft saved. The public version is unchanged.", {
            exact: true,
          }),
        ).toBeVisible();
        await page.getByRole("tab", { name: "Images", exact: true }).click();
        const images = page.getByRole("tabpanel", {
          name: "Images",
          exact: true,
        });
        const png = await sharp(randomBytes(2000 * 1000 * 3), {
          raw: { width: 2000, height: 1000, channels: 3 },
        })
          .png({ compressionLevel: 0 })
          .toBuffer();
        expect(png.length).toBeGreaterThan(4_500_000);
        expect(png.length).toBeLessThan(10_000_000);
        // Valid image plus harmless trailing bytes verifies the exact byte ceiling; re-encoding strips them.
        const bytes = Buffer.concat([
          png,
          Buffer.alloc(10_000_000 - png.length),
        ]);
        await images.getByLabel("Image file", { exact: true }).setInputFiles({
          name: "catalog-boundary.png",
          mimeType: "image/png",
          buffer: bytes,
        });
        await images.getByLabel("Alt text", { exact: true }).fill(alt);
        let prepares = 0,
          completes = 0;
        page.on("response", (response) => {
          const path = new URL(response.url()).pathname;
          if (path === "/api/admin/media/prepare" && response.status() === 200)
            prepares++;
          if (path === "/api/admin/media/complete" && response.status() === 200)
            completes++;
        });
        await images
          .getByRole("button", { name: "Upload image", exact: true })
          .click();
        await expect(
          images.getByRole("group", { name: "Selected image 1", exact: true }),
        ).toBeVisible();
        expect(prepares).toBe(1);
        expect(completes).toBe(1);
        await page
          .getByRole("button", { name: "Save draft", exact: true })
          .click();
        await expect(
          page.getByText("Draft saved. The public version is unchanged.", {
            exact: true,
          }),
        ).toBeVisible();
        expect((await visitor.request.get("/product/" + slug)).status()).toBe(
          404,
        );
        await page
          .getByRole("button", { name: "Preview saved draft", exact: true })
          .click();
        await expect(
          page.getByText("Private draft preview", { exact: true }),
        ).toBeVisible();
        const image = page
          .getByRole("region", { name: "Product gallery", exact: true })
          .getByRole("img", { name: alt, exact: true });
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (el) =>
                el instanceof HTMLImageElement &&
                el.complete &&
                el.naturalWidth > 0,
            ),
          )
          .toBe(true);
        await page
          .getByRole("link", { name: "Return to editor", exact: true })
          .click();
        await page
          .getByRole("tab", { name: "Publication", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Publish product", exact: true })
          .click();
        await page
          .getByRole("dialog", {
            name: "Publish this saved draft?",
            exact: true,
          })
          .getByRole("button", { name: "Confirm publish", exact: true })
          .click();
        await expect(
          page.locator(".editor-heading").getByText(/Status: published/),
        ).toBeVisible();
        await visit("/product/" + slug, publicPage);
        await expect(
          publicPage.getByRole("heading", { name: title, exact: true }),
        ).toBeVisible();
        await expect(
          publicPage
            .getByRole("main")
            .getByText("Tk 250.00 BDT", { exact: true }),
        ).toBeVisible();
        await expectPublicImage(alt);
        expect(
          await publicPage.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await expect(page).toHaveURL("https://127.0.0.1:3100" + editorPath);
        await page.getByRole("tab", { name: "Details", exact: true }).click();
        await page
          .getByLabel("Title", { exact: true })
          .fill(title + " revised");
        await page
          .getByRole("button", { name: "Save draft", exact: true })
          .click();
        await expect(
          page.getByText("Draft saved. The public version is unchanged.", {
            exact: true,
          }),
        ).toBeVisible();
        const old = await visitor.request.get("/product/" + slug);
        expect((await old.text()).includes(title + " revised")).toBe(false);
        await page
          .getByRole("tab", { name: "Publication", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Publish saved changes", exact: true })
          .click();
        await page
          .getByRole("dialog", {
            name: "Publish this saved draft?",
            exact: true,
          })
          .getByRole("button", { name: "Confirm publish", exact: true })
          .click();
        await expect(
          page.getByRole("dialog", {
            name: "Publish this saved draft?",
            exact: true,
          }),
        ).not.toBeVisible();
        await expect(
          page.locator(".editor-heading").getByText(/Status: published/),
        ).toBeVisible();
        await visit("/product/" + slug, publicPage);
        await expect(
          publicPage.getByRole("heading", {
            name: title + " revised",
            exact: true,
          }),
        ).toBeVisible();
        await expectPublicImage(alt);
        await expect(page).toHaveURL("https://127.0.0.1:3100" + editorPath);
        await page
          .getByRole("tab", { name: "Publication", exact: true })
          .click();
        await page
          .getByRole("button", { name: "Archive product", exact: true })
          .click();
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Confirm archive", exact: true })
          .click();
        await expect(
          page.locator(".editor-heading").getByText(/Status: archived/),
        ).toBeVisible();
        expect((await visitor.request.get("/product/" + slug)).status()).toBe(
          404,
        );
        expect(errors).toEqual([]);
      } finally {
        await visitor.close();
      }
    });
  }
}
