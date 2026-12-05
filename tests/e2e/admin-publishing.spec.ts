import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { fixtureImage } from "../helpers/media";
import { checkPublishedBrowsing } from "../helpers/accounts";
import {
  productSnapshotSchema,
  collectionSnapshotSchema,
} from "../../src/server/catalog/schemas";

async function signIn(page: Page) {
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  return account;
}
async function inlineCatalog(
  page: Page,
  kind: "author" | "category",
  name: string,
  slug: string,
  productType: "book" | "stationery" = "book",
) {
  await page.getByRole("button", { name: "Add " + kind, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add " + kind, exact: true });
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByLabel("URL slug", { exact: true }).fill(slug);
  if (kind === "category")
    await dialog
      .getByLabel("Product type", { exact: true })
      .selectOption(productType);
  await dialog
    .getByRole("button", { name: "Save " + kind + " draft", exact: true })
    .click();
  await expect(dialog.getByText("Draft saved.", { exact: true })).toBeVisible();
  const popup = page.waitForEvent("popup");
  await dialog
    .getByRole("link", { name: "Preview saved " + kind, exact: true })
    .click();
  const preview = await popup;
  await expect(
    preview.getByRole("heading", { name, exact: true }),
  ).toBeVisible();
  await expect(
    preview.getByText("Private saved catalog preview", { exact: true }),
  ).toBeVisible();
  await preview.close();
  await dialog
    .getByRole("button", { name: "Publish " + kind, exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Publish catalog item?", exact: true })
    .getByRole("button", { name: "Confirm publish", exact: true })
    .click();
  await expect(
    dialog.getByText("Catalog item published.", { exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: "Close Add " + kind, exact: true })
    .click();
}

test("administrator creates a two-variant book and publishes its collection entirely through forms", async ({
  page,
  playwright,
  browser,
}) => {
  test.setTimeout(90_000);
  await signIn(page);
  const run = randomUUID();
  const title = "Browser fixture book " + run;
  const slug = "browser-book-" + run;
  const author = "Browser fixture author " + run;
  const category = "Browser fixture category " + run;
  const alt = "Browser fixture cover " + run;
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(error.message.replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]")),
  );
  page.on("console", async (message) => {
    if (message.type() === "error")
      errors.push(message.text().replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]"));
    if (message.type() === "error" && message.text() === "JSHandle@object") {
      for (const argument of message.args()) {
        const value: unknown = await argument.jsonValue().catch(() => null);
        if (
          value &&
          typeof value === "object" &&
          "message" in value &&
          typeof value.message === "string"
        )
          errors.push(
            value.message.replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]"),
          );
      }
    }
  });
  await page.goto("/admin/products/new");
  await page.getByRole("button", { name: "Start draft", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "New product draft", exact: true }),
  ).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("URL slug", { exact: true }).fill(slug);
  await page
    .getByLabel("Short summary", { exact: true })
    .fill("Browser fixture summary entered through the product editor.");
  await page
    .getByRole("button", { name: "Add paragraph", exact: true })
    .click();
  await page
    .getByLabel("Paragraph text", { exact: true })
    .fill("Browser fixture description entered through the product editor.");
  await inlineCatalog(page, "author", author, "browser-author-" + run);
  await page
    .getByLabel("Author", { exact: true })
    .selectOption({ label: author + " · published" });
  await inlineCatalog(page, "category", category, "browser-category-" + run);
  await page.getByLabel(category + " · published", { exact: true }).check();
  await page.getByRole("tab", { name: "Variants", exact: true }).click();
  for (let index = 1; index <= 2; index++) {
    await page
      .getByRole("button", { name: "Add variant", exact: true })
      .click();
    const group = page.getByRole("group", {
      name: "Variant " + index,
      exact: true,
    });
    await group
      .getByLabel("SKU", { exact: true })
      .fill("BROWSER-" + run + "-" + index);
    await group
      .getByLabel("Edition", { exact: true })
      .fill(index === 1 ? "Fixture local" : "Fixture imported");
    await group
      .getByLabel("Format", { exact: true })
      .fill(index === 1 ? "Paperback" : "Hardcover");
    await group
      .getByLabel("Price (Tk)", { exact: true })
      .fill(index === 1 ? "239.99" : "499.50");
    if (index === 1)
      await group
        .getByLabel("Compare-at price (Tk, optional)", { exact: true })
        .fill("300");
    if (index === 1)
      await group
        .getByLabel("Availability", { exact: true })
        .selectOption("in_stock");
  }
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByText("Draft saved. The public version is unchanged.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Images", exact: true }).click();
  const images = page.getByRole("tabpanel", { name: "Images", exact: true });
  await images.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "browser-fixture.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await images.getByLabel("Alt text", { exact: true }).fill(alt);
  await images
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(
    images.getByRole("group", { name: "Selected image 1", exact: true }),
  ).toBeVisible();
  await images.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "back-fixture.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await images.getByLabel("Alt text", { exact: true }).fill(alt + " back");
  await images
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(
    images.getByRole("group", { name: "Selected image 2", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Details", exact: true }).click();
  await page.getByRole("button", { name: "Add image", exact: true }).click();
  const bodyImage = page.getByRole("dialog", {
    name: "Choose a content image",
    exact: true,
  });
  await bodyImage.getByLabel("Find an image", { exact: true }).fill(alt);
  await bodyImage.getByRole("checkbox", { name: alt, exact: true }).click();
  await expect(bodyImage).not.toBeVisible();
  await page
    .getByLabel("Image block caption", { exact: true })
    .fill("Browser fixture body image caption.");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByText("Draft saved. The public version is unchanged.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Inventory", exact: true }).click();
  await page.getByLabel("Quantity change", { exact: true }).fill("3");
  await page
    .getByLabel("Explanation", { exact: true })
    .fill("Browser fixture opening receipt.");
  await page
    .getByRole("button", { name: "Post stock change", exact: true })
    .click();
  await expect(
    page.getByText("Stock change recorded.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Preview saved draft", exact: true })
    .click();
  await expect(
    page.getByText("Private draft preview", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(
    page.getByRole("main").getByText("Tk 239.99 BDT", { exact: true }),
  ).toBeVisible();
  const gallery = page.getByRole("region", {
    name: "Product gallery",
    exact: true,
  });
  const cover = gallery.getByRole("img", { name: alt, exact: true });
  await cover.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      cover.evaluate(
        (element) =>
          element instanceof HTMLImageElement &&
          element.complete &&
          element.naturalWidth > 0,
      ),
    )
    .toBe(true);
  await gallery
    .getByRole("button", { name: "View image 2", exact: true })
    .click();
  await expect(
    gallery.getByRole("img", { name: alt + " back", exact: true }),
  ).toBeVisible();
  await gallery
    .getByRole("button", { name: "View image 1", exact: true })
    .click();
  await page
    .getByRole("group", { name: "Choose an edition or option", exact: true })
    .getByRole("radio")
    .nth(0)
    .focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page
      .getByRole("group", { name: "Choose an edition or option", exact: true })
      .getByRole("radio")
      .nth(1),
  ).toBeChecked();
  await expect(
    page.getByRole("main").getByText("Tk 499.50 BDT", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("group", { name: "Choose an edition or option", exact: true })
    .getByRole("radio")
    .nth(0)
    .check();
  await expect(
    page.getByRole("main").getByText("Stock: 3", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const guest = await playwright.request.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
  });
  try {
    const privateProduct = await guest.get("/product/" + slug);
    expect((await privateProduct.text()).includes(title)).toBe(false);
    const denied = await guest.get("/admin/products/" + id + "/preview", {
      maxRedirects: 0,
    });
    expect([303, 307].includes(denied.status())).toBe(true);
    expect((await denied.text()).includes(title)).toBe(false);
    await page
      .getByRole("link", { name: "Return to editor", exact: true })
      .click();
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
    const stored = await browserTestDatabase().product.findUniqueOrThrow({
      where: { id },
      include: { publishedSnapshot: true, variants: true },
    });
    const published = productSnapshotSchema.parse(
      stored.publishedSnapshot!.data,
    );
    expect(
      published.title === title &&
        published.variants.length === 2 &&
        stored.variants.find(
          (variant) => variant.sku === ("BROWSER-" + run + "-1").toUpperCase(),
        )?.stock === 3,
    ).toBe(true);
    expect(
      (
        await guest.get("/api/media/" + published.images[0].mediaAssetId)
      ).status(),
    ).toBe(200);
    const visitor = await browser.newContext({
      baseURL: "https://127.0.0.1:3100",
      ignoreHTTPSErrors: true,
      viewport: page.viewportSize() ?? undefined,
    });
    try {
      const publicPage = await visitor.newPage();
      await publicPage.goto("/product/" + slug);
      await expect(
        publicPage.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      await expect(
        publicPage
          .getByRole("main")
          .getByText("Tk 239.99 BDT", { exact: true }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("main").getByText("In stock", { exact: true }),
      ).toBeVisible();
      await expect(
        publicPage
          .getByRole("main")
          .getByText("Browser fixture body image caption.", {
            exact: true,
          }),
      ).toBeVisible();
      await publicPage
        .getByRole("group", {
          name: "Choose an edition or option",
          exact: true,
        })
        .getByRole("radio")
        .nth(1)
        .check();
      await expect(
        publicPage
          .getByRole("main")
          .getByText("Tk 499.50 BDT", { exact: true }),
      ).toBeVisible();
      await expect(
        publicPage.getByRole("main").getByText("Out of stock", { exact: true }),
      ).toBeVisible();
      await expect(
        publicPage
          .getByRole("main")
          .getByText("Online ordering is not available yet.", {
            exact: true,
          }),
      ).toBeVisible();
      expect(
        await publicPage.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    } finally {
      await visitor.close();
    }
    await page
      .getByRole("navigation", { name: "Administration", exact: true })
      .getByRole("link", { name: "Collections", exact: true })
      .click();
    const collectionName = "Browser fixture collection " + run;
    const collectionSlug = "browser-collection-" + run;
    await page
      .getByLabel("New collection name", { exact: true })
      .fill(collectionName);
    await page
      .getByRole("button", { name: "Start collection draft", exact: true })
      .click();
    await expect(
      page.getByLabel("Collection name", { exact: true }),
    ).toHaveValue(collectionName);
    const collectionId = new URL(page.url()).pathname.split("/").at(-1)!;
    await page
      .getByLabel("Collection URL slug", { exact: true })
      .fill(collectionSlug);
    await page
      .getByRole("button", { name: "Add paragraph", exact: true })
      .click();
    await page
      .getByLabel("Paragraph text", { exact: true })
      .fill("Collection story entered through the browser.");
    await page.getByLabel("Find an image", { exact: true }).fill(alt);
    await page.getByRole("checkbox", { name: alt, exact: true }).check();
    await page
      .getByLabel("Find a collection product by title or SKU", { exact: true })
      .fill(title);
    await page
      .getByRole("button", { name: "Search collection products", exact: true })
      .click();
    await page
      .getByRole("checkbox", { name: title + " (published)", exact: true })
      .check();
    await page
      .getByRole("button", { name: "Save collection draft", exact: true })
      .click();
    await expect(
      page.getByText("Collection draft saved.", { exact: true }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Preview saved collection", exact: true })
      .click();
    await expect(
      page.getByText("Private saved collection preview", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: collectionName, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("listitem").filter({ hasText: title }),
    ).toBeVisible();
    await page
      .getByRole("main")
      .getByRole("img", { name: alt, exact: true })
      .scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page
          .getByRole("img", { name: alt, exact: true })
          .evaluate(
            (element) =>
              element instanceof HTMLImageElement &&
              element.complete &&
              element.naturalWidth > 0,
          ),
      )
      .toBe(true);
    const deniedCollection = await guest.get(
      "/admin/collections/" + collectionId + "?preview=1",
      { maxRedirects: 0 },
    );
    expect([303, 307].includes(deniedCollection.status())).toBe(true);
    expect((await deniedCollection.text()).includes(collectionName)).toBe(
      false,
    );
    await page
      .getByRole("link", { name: "Back to collection editor", exact: true })
      .click();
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
    const liveCollection = async () =>
      collectionSnapshotSchema.parse(
        (
          await browserTestDatabase().collection.findUniqueOrThrow({
            where: { id: collectionId },
            include: { publishedSnapshot: true },
          })
        ).publishedSnapshot!.data,
      );
    expect((await liveCollection()).productIds).toEqual([id]);
    expect((await liveCollection()).imageMediaId).toBe(
      published.images[0].mediaAssetId,
    );
    const browsing = await browser.newContext({
      baseURL: "https://127.0.0.1:3100",
      ignoreHTTPSErrors: true,
      viewport: page.viewportSize() ?? undefined,
      reducedMotion: "reduce",
    });
    try {
      await checkPublishedBrowsing(await browsing.newPage(), {
        title,
        author,
        category,
        categorySlug: "browser-category-" + run,
        collectionName,
        collectionSlug,
        alt,
      });
    } finally {
      await browsing.close();
    }
    const collectionEditorUrl = page.url();
    for (const [kind, option, label] of [
      ["product", "products", title],
      ["category", "categories", category],
      ["collection", "collections", collectionName],
    ] as const) {
      await page.goto("/admin/content/homepage");
      await page
        .getByLabel("Section key", { exact: true })
        .fill("featured-" + kind + "-" + run);
      await page
        .getByLabel("Section type", { exact: true })
        .selectOption(option);
      const heading = "Browser selected " + kind + " " + run;
      await page.getByLabel("Content title", { exact: true }).fill(heading);
      await page.getByLabel("Find a " + kind, { exact: true }).fill(label);
      await page
        .getByRole("button", { name: "Search " + kind + "s", exact: true })
        .click();
      await page
        .getByRole("checkbox", { name: label + " (published)", exact: true })
        .check();
      await page
        .getByRole("button", { name: "Save content draft", exact: true })
        .click();
      await expect(
        page.getByText(
          "Content draft saved. The public version is unchanged.",
          { exact: true },
        ),
      ).toBeVisible();
      await expect(page).toHaveURL(/kind=homepage&edit=[0-9a-f-]{36}$/);
      await page
        .getByRole("button", { name: "Publish content", exact: true })
        .click();
      await page
        .getByRole("dialog", {
          name: "Publish this saved content?",
          exact: true,
        })
        .getByRole("button", { name: "Confirm publish", exact: true })
        .click();
      await expect(
        page.getByText("Content published.", { exact: true }),
      ).toBeVisible();
      const publicHome = await browser.newPage({
        baseURL: "https://127.0.0.1:3100",
        ignoreHTTPSErrors: true,
        viewport: page.viewportSize() ?? undefined,
      });
      try {
        await publicHome.goto("/");
        const section = publicHome.getByRole("region", {
          name: heading,
          exact: true,
        });
        await expect(
          section.getByRole("link", { name: label, exact: true }),
        ).toBeVisible();
        if (kind === "product")
          await expect(section).toContainText("Tk 239.99 BDT");
      } finally {
        await publicHome.close();
      }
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
    await page.goto(collectionEditorUrl);
    await page
      .getByLabel("Collection name", { exact: true })
      .fill(collectionName + " edited");
    await page
      .getByRole("button", { name: "Remove product 1", exact: true })
      .click();
    await page.getByRole("link", { name: "Products", exact: true }).click();
    await page
      .getByRole("dialog", {
        name: "Leave unsaved collection changes?",
        exact: true,
      })
      .getByRole("button", { name: "Stay and edit", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Save collection draft", exact: true })
      .click();
    await expect(
      page.getByText("Collection draft saved.", { exact: true }),
    ).toBeVisible();
    expect((await liveCollection()).name).toBe(collectionName);
    expect((await liveCollection()).productIds).toEqual([id]);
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
    expect((await liveCollection()).name).toBe(collectionName + " edited");
    expect((await liveCollection()).productIds).toEqual([]);
    await page
      .getByRole("button", { name: "Archive collection", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Archive this collection?", exact: true })
      .getByRole("button", { name: "Confirm archive", exact: true })
      .click();
    await expect(
      page.getByText("Collection archived.", { exact: true }),
    ).toBeVisible();
    expect(
      (
        await browserTestDatabase().collection.findUniqueOrThrow({
          where: { id: collectionId },
        })
      ).status,
    ).toBe("archived");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await guest.dispose();
  }
});

test("administrator publishes stationery color and size variants and archives the product", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  await signIn(page);
  const run = randomUUID();
  const title = "Browser fixture notebook " + run;
  const slug = "notebook-" + run;
  const category = "Browser fixture stationery " + run;
  const alt = "Browser fixture stationery cover " + run;
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(error.message.replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]")),
  );
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(message.text().replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]"));
  });
  await page.goto("/admin/products/new");
  await page
    .getByLabel("Product type", { exact: true })
    .selectOption("stationery");
  await page.getByRole("button", { name: "Start draft", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("URL slug", { exact: true }).fill(slug);
  await page
    .getByLabel("Short summary", { exact: true })
    .fill("Stationery browser fixture summary.");
  await page
    .getByRole("button", { name: "Add paragraph", exact: true })
    .click();
  await page
    .getByLabel("Paragraph text", { exact: true })
    .fill("Stationery browser fixture description.");
  await inlineCatalog(
    page,
    "category",
    category,
    "stationery-category-" + run,
    "stationery",
  );
  await page.getByLabel(category + " · published", { exact: true }).check();
  await page.getByRole("tab", { name: "Variants", exact: true }).click();
  for (let index = 1; index <= 2; index++) {
    await page
      .getByRole("button", { name: "Add variant", exact: true })
      .click();
    const group = page.getByRole("group", {
      name: "Variant " + index,
      exact: true,
    });
    await group
      .getByLabel("SKU", { exact: true })
      .fill("NOTEBOOK-" + run + "-" + index);
    await group
      .getByLabel("Color", { exact: true })
      .fill(index === 1 ? "Green" : "Blue");
    await group
      .getByLabel("Size", { exact: true })
      .fill(index === 1 ? "A5" : "A4");
    await group
      .getByLabel("Price (Tk)", { exact: true })
      .fill(index === 1 ? "39.50" : "79.99");
  }
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByText("Draft saved. The public version is unchanged.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Images", exact: true }).click();
  const images = page.getByRole("tabpanel", { name: "Images", exact: true });
  await images.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "stationery.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await images.getByLabel("Alt text", { exact: true }).fill(alt);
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
  const visitor = await browser.newContext({
    baseURL: "https://127.0.0.1:3100",
    ignoreHTTPSErrors: true,
    viewport: { width: 768, height: 1024 },
    reducedMotion: "no-preference",
  });
  try {
    const publicPage = await visitor.newPage();
    await publicPage.goto("/product/" + slug);
    expect(
      await publicPage.evaluate(
        () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      ),
    ).toBe(false);
    await expect(
      publicPage.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("heading", { name: "Green · A5", exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("main").getByText("Tk 39.50 BDT", { exact: true }),
    ).toBeVisible();
    await publicPage
      .getByRole("group", { name: "Choose an edition or option", exact: true })
      .getByRole("radio")
      .nth(1)
      .check();
    await expect(
      publicPage.getByRole("heading", { name: "Blue · A4", exact: true }),
    ).toBeVisible();
    await expect(
      publicPage.getByRole("main").getByText("Tk 79.99 BDT", { exact: true }),
    ).toBeVisible();
    expect(
      await publicPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Archive product", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Archive this product?", exact: true })
      .getByRole("button", { name: "Confirm archive", exact: true })
      .click();
    await expect(
      page.locator(".editor-heading").getByText(/Status: archived/),
    ).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByRole("heading", { name: "Page not found", exact: true }),
    ).toBeVisible();
    expect(
      (await browserTestDatabase().product.findUniqueOrThrow({ where: { id } }))
        .status,
    ).toBe("archived");
    expect(
      await browserTestDatabase().variant.count({ where: { productId: id } }),
    ).toBe(2);
  } finally {
    await visitor.close();
  }
  expect(errors).toEqual([]);
});

test("unsaved navigation requires a choice and direct Server Action replay cannot bypass current roles", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/products/new");
  await page.getByRole("button", { name: "Start draft", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "New product draft", exact: true }),
  ).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  await page
    .getByLabel("Title", { exact: true })
    .fill("Unsaved browser fixture " + randomUUID());
  await page.getByRole("link", { name: "Products", exact: true }).click();
  const warning = page.getByRole("dialog", {
    name: "Leave unsaved changes?",
    exact: true,
  });
  await expect(warning).toBeVisible();
  await warning
    .getByRole("button", { name: "Close Leave unsaved changes?", exact: true })
    .click();
  const saveRequest = page.waitForRequest(
    (request) =>
      request.method() === "POST" && !!request.headers()["next-action"],
  );
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  const action = await saveRequest;
  await expect(
    page.getByText("Draft saved. The public version is unchanged.", {
      exact: true,
    }),
  ).toBeVisible();
  const database = browserTestDatabase();
  const product = await database.product.findUniqueOrThrow({ where: { id } });
  const beforeAudit = await database.auditLog.count({
    where: { entityId: id },
  });
  const beforeRevisions = await database.publicationSnapshot.count({
    where: { productId: id },
  });
  const headers = { ...action.headers(), origin: "https://127.0.0.1:3100" };
  const authorizedReplay = await page.request.post("/", {
    headers,
    data: action.postDataBuffer()!,
    maxRedirects: 0,
  });
  expect((await authorizedReplay.text()).includes("another window")).toBe(true);
  for (const role of ["staff", "customer"] as const) {
    await database.user.update({
      where: { id: product.updatedById },
      data: { role },
    });
    const denied = await page.request.post("/", {
      headers,
      data: action.postDataBuffer()!,
      maxRedirects: 0,
    });
    const deniedBody = await denied.text();
    // The installed Next forwarding handler returns exact empty JSON when the
    // destination worker's middleware denies the action instead of emitting Flight.
    const blockedForward =
      denied.status() === 200 &&
      denied.headers()["content-type"]?.startsWith("application/json") &&
      deniedBody.trim() === "{}";
    expect(
      deniedBody.includes("Please sign in again") ||
        [303, 307, 403].includes(denied.status()) ||
        blockedForward,
    ).toBe(true);
    expect(
      (await database.product.findUniqueOrThrow({ where: { id } })).version,
    ).toBe(product.version);
    expect(await database.auditLog.count({ where: { entityId: id } })).toBe(
      beforeAudit,
    );
    expect(
      await database.publicationSnapshot.count({ where: { productId: id } }),
    ).toBe(beforeRevisions);
  }
});

test("administrator edits image details with keyboard positioning and archives an unused image", async ({
  page,
}) => {
  await signIn(page);
  const alt = "Metadata browser fixture " + randomUUID();
  await page.goto("/admin/media");
  const uploadForm = page.locator("form").filter({
    has: page.getByRole("heading", { name: "Upload an image", exact: true }),
  });
  await uploadForm.getByLabel("Image file", { exact: true }).setInputFiles({
    name: "metadata-fixture.png",
    mimeType: "image/png",
    buffer: await fixtureImage(),
  });
  await uploadForm.getByLabel("Alt text", { exact: true }).fill(alt);
  const uploadReply = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/admin/media" &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Upload image", exact: true }).click();
  const upload = await uploadReply;
  expect(upload.status()).toBe(200);
  const payload = (await upload.json()) as { media: { id: string } };
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: alt, exact: true }) });
  await row.getByText("Edit image details", { exact: true }).click();
  await row.getByLabel("Alt text", { exact: true }).fill(alt + " edited");
  await row
    .getByLabel("Caption", { exact: true })
    .fill("Browser fixture caption");
  await row.getByLabel("Horizontal focal point", { exact: true }).focus();
  await page.keyboard.press("End");
  await row.getByLabel("Vertical focal point", { exact: true }).focus();
  await page.keyboard.press("Home");
  await row
    .getByRole("button", { name: "Save image details", exact: true })
    .click();
  const edited = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: alt + " edited", exact: true }),
  });
  await expect(
    edited.getByText(
      "Image details saved. Save a new draft and republish its content to update saved image details.",
      { exact: true },
    ),
  ).toBeVisible();
  const stored = await browserTestDatabase().mediaAsset.findUniqueOrThrow({
    where: { id: payload.media.id },
  });
  expect(
    stored.alt === alt + " edited" &&
      stored.caption === "Browser fixture caption" &&
      stored.focalX === 100 &&
      stored.focalY === 0,
  ).toBe(true);
  await edited
    .getByLabel("I want to archive this unused image", { exact: true })
    .check();
  await edited
    .getByRole("button", { name: "Archive image", exact: true })
    .click();
  await expect(
    edited.getByText("This image is archived.", { exact: true }),
  ).toBeVisible();
  expect(
    (
      await browserTestDatabase().mediaAsset.findUniqueOrThrow({
        where: { id: payload.media.id },
      })
    ).status,
  ).toBe("archived");
  expect(
    (
      await page.request.get("/api/media/" + payload.media.id + "?preview=1")
    ).status(),
  ).toBe(404);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
