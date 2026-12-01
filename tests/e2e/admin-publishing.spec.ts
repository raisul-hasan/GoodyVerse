import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { fixtureImage } from "../helpers/media";
import { productSnapshotSchema } from "../../src/server/catalog/schemas";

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
) {
  await page.getByRole("button", { name: "Add " + kind, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add " + kind, exact: true });
  await dialog.getByLabel("Name", { exact: true }).fill(name);
  await dialog.getByLabel("URL slug", { exact: true }).fill(slug);
  await dialog
    .getByRole("button", { name: "Save " + kind + " draft", exact: true })
    .click();
  await expect(dialog.getByText("Draft saved.", { exact: true })).toBeVisible();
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

test("administrator creates and publishes a two-variant book entirely through catalog forms", async ({
  page,
  playwright,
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
  page.on("console", (message) => {
    if (message.type() === "error")
      errors.push(message.text().replace(/[A-Za-z0-9+/_=-]{32,}/g, "[opaque]"));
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
  await expect(page.getByText("Tk 239.99 BDT", { exact: true })).toBeVisible();
  const cover = page.getByRole("img", { name: alt, exact: true });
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
    expect(errors).toEqual([]);
  } finally {
    await guest.dispose();
  }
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
