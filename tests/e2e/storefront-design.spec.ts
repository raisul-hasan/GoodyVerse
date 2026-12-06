import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
} from "../helpers/accounts";
import { fixtureCover } from "../helpers/media";

test("central presets, compact header and responsive filter controls remain keyboard usable", async ({
  page,
}) => {
  await page.goto("/shop");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "charcoal");
  const trigger = page.getByRole("button", {
    name: "Search catalog",
    exact: true,
  });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const search = page.getByRole("dialog", {
    name: "Search catalog",
    exact: true,
  });
  await expect(search).toBeVisible();
  await search.getByRole("searchbox").fill("keyboard fixture");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    const filters = page.getByRole("button", {
      name: "Filter and sort",
      exact: true,
    });
    await filters.click();
    const sheet = page.getByRole("dialog", {
      name: "Filter catalog",
      exact: true,
    });
    await expect(sheet).toHaveAttribute("data-position", "bottom");
    await expect(
      sheet.getByLabel("Minimum price (Tk)", { exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(filters).toBeFocused();
  } else {
    await expect(
      page.getByRole("complementary", { name: "Catalog filters" }),
    ).toBeVisible();
  }
  for (const theme of ["charcoal", "paper-pine"] as const) {
    // Test-only selection exercises the same allowlisted root attribute, without a public toggle.
    await page
      .locator("html")
      .evaluate((html, value) => html.setAttribute("data-theme", value), theme);
    await expect(page.locator("html")).toHaveCSS(
      "background-color",
      theme === "charcoal" ? "rgb(34, 34, 34)" : "rgb(248, 247, 242)",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

async function publishInline(
  page: Page,
  kind: "author" | "category",
  name: string,
  slug: string,
) {
  await page.getByRole("button", { name: `Add ${kind}`, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: `Add ${kind}`, exact: true });
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByLabel("URL slug", { exact: true }).fill(slug);
  if (kind === "category")
    await dialog
      .getByLabel("Product type", { exact: true })
      .selectOption("book");
  await dialog
    .getByRole("button", { name: `Save ${kind} draft`, exact: true })
    .click();
  await expect(dialog.getByText("Draft saved.", { exact: true })).toBeVisible();
  await dialog
    .getByRole("button", { name: `Publish ${kind}`, exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Publish catalog item?", exact: true })
    .getByRole("button", { name: "Confirm publish", exact: true })
    .click();
  await expect(
    dialog.getByText("Catalog item published.", { exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: `Close Add ${kind}`, exact: true })
    .click();
}

test("form-authored publications produce nine cards, numbered pages, real counts and reference layouts", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  const actor = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, actor);
  await enrollThroughApi(page);
  const run = randomUUID().slice(0, 8);
  const prefix = `Layout ${run}`;
  const author = `Layout author ${run}`;
  const category = `Layout books ${run}`;
  const slugs: string[] = [];
  for (let index = 1; index <= 10; index++) {
    if (index === 1) await page.goto("/admin/products/new");
    else {
      await page
        .getByRole("navigation", { name: "Administration", exact: true })
        .getByRole("link", { name: "Products", exact: true })
        .click();
      await expect(page).toHaveURL(/\/admin\/products$/);
      await page
        .getByRole("link", { name: "Add product", exact: true })
        .click();
      await expect(page).toHaveURL(/\/admin\/products\/new$/);
    }
    await page
      .getByRole("button", { name: "Start draft", exact: true })
      .click();
    await page
      .getByLabel("Title", { exact: true })
      .fill(`${prefix}: Paper study ${index}`);
    const slug = `layout-${run}-${index}`;
    slugs.push(slug);
    await page.getByLabel("URL slug", { exact: true }).fill(slug);
    await page
      .getByLabel("Short summary", { exact: true })
      .fill("Technical layout evidence entered through guarded admin forms.");
    await page
      .getByRole("button", { name: "Add paragraph", exact: true })
      .click();
    await page
      .getByLabel("Paragraph text", { exact: true })
      .fill(
        "Isolated test content. This is not a merchant product or a production book.",
      );
    if (index === 1) {
      await publishInline(page, "author", author, `layout-author-${run}`);
      await publishInline(page, "category", category, `layout-category-${run}`);
    }
    await page
      .getByLabel("Author", { exact: true })
      .selectOption({ label: author + " · published" });
    await page.getByLabel(category + " · published", { exact: true }).check();
    await page.getByRole("tab", { name: "Variants", exact: true }).click();
    await page
      .getByRole("button", { name: "Add variant", exact: true })
      .click();
    const variant = page.getByRole("group", { name: "Variant 1", exact: true });
    await variant
      .getByLabel("SKU", { exact: true })
      .fill(`LAYOUT-${run}-${index}`);
    await variant
      .getByLabel("Edition", { exact: true })
      .fill("Technical edition");
    await variant.getByLabel("Format", { exact: true }).fill("Paperback");
    await variant.getByLabel("Price (Tk)", { exact: true }).fill("240");
    await variant
      .getByLabel("Compare-at price (Tk, optional)", { exact: true })
      .fill("300");
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(
      page.getByText("Draft saved. The public version is unchanged.", {
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Images", exact: true }).click();
    const images = page.getByRole("tabpanel", { name: "Images", exact: true });
    await images.getByLabel("Image file", { exact: true }).setInputFiles({
      name: `layout-${index}.png`,
      mimeType: "image/png",
      buffer: await fixtureCover(index),
    });
    await images
      .getByLabel("Alt text", { exact: true })
      .fill(`${prefix} cover ${index}`);
    await images
      .getByRole("button", { name: "Upload image", exact: true })
      .click();
    await expect(
      images.getByRole("group", { name: "Selected image 1", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await expect(
      page.getByText("Draft saved. The public version is unchanged.", {
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Publication", exact: true }).click();
    await page
      .getByRole("button", { name: "Publish product", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Publish this saved draft?", exact: true })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.locator(".editor-heading").getByText(/Status: published/),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", {
        name: "Publish this saved draft?",
        exact: true,
      }),
    ).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "Publish saved changes", exact: true }),
    ).toBeEnabled();
  }
  await page
    .getByRole("navigation", { name: "Administration", exact: true })
    .getByRole("link", { name: "Collections", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/collections$/);
  const collection = `Layout collection ${run}`;
  await page
    .getByLabel("New collection name", { exact: true })
    .fill(collection);
  await page
    .getByRole("button", { name: "Start collection draft", exact: true })
    .click();
  await page
    .getByLabel("Collection URL slug", { exact: true })
    .fill(`layout-collection-${run}`);
  await page.getByLabel("Featured collection", { exact: true }).check();
  await page
    .getByRole("button", { name: "Add paragraph", exact: true })
    .click();
  await page
    .getByLabel("Paragraph text", { exact: true })
    .fill("A technical collection assembled through the administrator editor.");
  await page
    .getByLabel("Find an image", { exact: true })
    .fill(`${prefix} cover 1`);
  await page
    .getByRole("checkbox", { name: `${prefix} cover 1`, exact: true })
    .check();
  await page
    .getByLabel("Find a collection product by title or SKU", { exact: true })
    .fill(prefix);
  await page
    .getByRole("button", { name: "Search collection products", exact: true })
    .click();
  for (let index = 1; index <= 10; index++)
    await page
      .getByRole("checkbox", {
        name: `${prefix}: Paper study ${index} (published)`,
        exact: true,
      })
      .check();
  await page
    .getByRole("button", { name: "Save collection draft", exact: true })
    .click();
  await expect(
    page.getByText("Collection draft saved.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Publish collection", exact: true })
    .click();
  await page
    .getByRole("dialog", {
      name: "Publish this saved collection?",
      exact: true,
    })
    .getByRole("button", { name: "Confirm publish", exact: true })
    .click();
  await expect(
    page.getByText("Collection published.", { exact: true }),
  ).toBeVisible();
  const heroTitle = `Paper studies ${run}`;
  const productsTitle = `Selected studies ${run}`;
  for (const type of ["hero", "products"]) {
    await page.goto("/admin/content/homepage");
    await page
      .getByLabel("Section key", { exact: true })
      .fill(`layout-${type}-${run}`);
    await page.getByLabel("Section type", { exact: true }).selectOption(type);
    await page
      .getByLabel("Content title", { exact: true })
      .fill(type === "hero" ? heroTitle : productsTitle);
    await page
      .getByLabel("Section eyebrow", { exact: true })
      .fill("Technical layout review");
    await page
      .getByLabel("Content summary", { exact: true })
      .fill("Form-authored test content for the reference comparison.");
    await page
      .getByLabel("Button label", { exact: true })
      .fill(type === "hero" ? "Browse studies" : "View all studies");
    await page
      .getByLabel("Button destination", { exact: true })
      .fill(`/collections/layout-collection-${run}`);
    if (type === "hero") {
      await page
        .getByLabel("Secondary button label", { exact: true })
        .fill("Explore categories");
      await page
        .getByLabel("Secondary button destination", { exact: true })
        .fill("/category");
      await page
        .getByRole("button", { name: "Choose section image", exact: true })
        .click();
      const picker = page.getByRole("dialog", {
        name: "Choose a section image",
        exact: true,
      });
      await picker
        .getByLabel("Find an image", { exact: true })
        .fill(`${prefix} cover 1`);
      await picker
        .getByRole("checkbox", { name: `${prefix} cover 1`, exact: true })
        .click();
      await expect(picker).not.toBeVisible();
    } else {
      await page.getByLabel("Find a product", { exact: true }).fill(prefix);
      await page
        .getByRole("button", { name: "Search products", exact: true })
        .click();
      for (let index = 1; index <= 4; index++)
        await page
          .getByRole("checkbox", {
            name: `${prefix}: Paper study ${index} (published)`,
            exact: true,
          })
          .check();
    }
    await page
      .getByRole("button", { name: "Save content draft", exact: true })
      .click();
    await expect(page).toHaveURL(/kind=homepage&edit=[0-9a-f-]{36}$/);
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
  const visitor = await browser.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
    viewport: page.viewportSize() ?? undefined,
    reducedMotion: "reduce",
  });
  try {
    const view = await visitor.newPage();
    const errors: string[] = [];
    view.on("pageerror", (error) => errors.push(error.message));
    view.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await view.goto("/shop?q=" + encodeURIComponent(prefix));
    await expect(
      view.locator(".catalog-product-grid .product-card"),
    ).toHaveCount(9);
    const pages = view.getByRole("navigation", {
      name: "Catalog pages",
      exact: true,
    });
    await expect(
      pages.getByRole("link", { name: "Page 1", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await pages.getByRole("link", { name: "Page 2", exact: true }).click();
    await expect(
      view.locator(".catalog-product-grid .product-card"),
    ).toHaveCount(1);
    await expect(view).toHaveURL(/page=2/);
    await view.goto("/category");
    const tile = view.getByRole("article").filter({
      has: view.getByRole("heading", { name: category, exact: true }),
    });
    await expect(tile).toContainText("10 published products");
    await view.goto("/collections");
    const collectionCard = view.getByRole("article").filter({
      has: view.getByRole("heading", { name: collection, exact: true }),
    });
    await expect(collectionCard).toContainText("10 published products");
    await expect(collectionCard).toHaveClass(/collection-featured/);
    await view.goto("/");
    const selected = view.getByRole("region", {
      name: productsTitle,
      exact: true,
    });
    await expect(selected.locator(".product-card")).toHaveCount(4);
    await expect(
      selected.getByRole("link", { name: "View all studies", exact: false }),
    ).toHaveAttribute("href", `/collections/layout-collection-${run}`);
    await view.goto("/sale?q=" + encodeURIComponent(prefix));
    await expect(
      view.locator(".catalog-product-grid .product-card"),
    ).toHaveCount(9);
    await expect(view.locator(".product-card").first()).toContainText(
      "20% off",
    );
    if (testInfo.project.name.startsWith("chromium")) {
      for (const width of [360, 768, 1280]) {
        await view.setViewportSize({ width, height: 900 });
        await view.goto("/shop?q=" + encodeURIComponent(prefix));
        for (const theme of ["charcoal", "paper-pine"]) {
          await view
            .locator("html")
            .evaluate(
              (html, value) => html.setAttribute("data-theme", value),
              theme,
            );
          await view.evaluate(async () => {
            await document.fonts.ready;
          });
          for (const image of await view
            .getByRole("main")
            .locator(".product-card img")
            .all())
            await image.scrollIntoViewIfNeeded();
          await view.evaluate(() => scrollTo(0, 0));
          expect(
            await view.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          ).toBe(true);
          const columns = await view
            .locator(".catalog-product-grid")
            .evaluate(
              (grid) =>
                getComputedStyle(grid).gridTemplateColumns.split(" ").length,
            );
          expect(columns).toBe(width === 360 ? 2 : 3);
          const header = await view.getByRole("banner").boundingBox();
          expect(header!.height).toBeLessThan(100);
          if (width === 1280) {
            const shell = await view
              .locator(".site-header-inner")
              .boundingBox();
            expect(shell!.width / width).toBeGreaterThan(0.77);
            expect(shell!.width / width).toBeLessThanOrEqual(0.8);
          }
          await view.screenshot({
            caret: "initial",
            path: `.local/visual/correction-shop-${theme}-${width}-${run}.png`,
            fullPage: true,
          });
        }
        await view.goto("/product/" + slugs[0]);
        await expect(
          view.getByRole("heading", {
            name: `${prefix}: Paper study 1`,
            exact: true,
          }),
        ).toBeVisible();
        await view.screenshot({
          caret: "initial",
          path: `.local/visual/correction-product-${width}-${run}.png`,
          fullPage: true,
        });
        await view.goto("/");
        for (const [name, label] of [
          [heroTitle, "hero"],
          [productsTitle, "home-products"],
        ]) {
          const section = view
            .getByRole("main")
            .getByRole("region", { name, exact: true });
          if (label === "hero") {
            const heading = section.getByRole("heading", {
              name: heroTitle,
              exact: true,
            });
            await expect(heading).toBeVisible();
            let size = Number.NaN;
            await expect
              .poll(async () => {
                size = await heading.evaluate((node) =>
                  parseFloat(getComputedStyle(node).fontSize),
                );
                return size;
              })
              .toBeGreaterThanOrEqual(32);
            expect(size).toBeLessThanOrEqual(44);
          }
          for (const image of await section.locator("img").all())
            await image.scrollIntoViewIfNeeded();
          await section.screenshot({
            caret: "initial",
            path: `.local/visual/correction-${label}-${width}-${run}.png`,
          });
        }
        await view.goto("/collections");
        await collectionCard.screenshot({
          caret: "initial",
          path: `.local/visual/correction-collection-${width}-${run}.png`,
        });
      }
    }
    expect(errors).toEqual([]);
  } finally {
    await visitor.close();
  }
});
