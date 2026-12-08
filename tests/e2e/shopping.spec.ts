import { expect, test } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { shoppingBrowserProductFixture } from "../helpers/shopping";
import { customerMailLink } from "../helpers/customer-mail";
import { shoppingReplySchema } from "../../src/server/shopping/schemas";
import { shoppingCookieName } from "../../src/server/shopping/policy";
test.use({ trace: "off" });
test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await page.goto("about:blank").catch(() => undefined);
});
const origin = "https://127.0.0.1:3100";
test("guest uses published options, persistent favorites, drawer, quantities and authoritative counts", async ({
  page,
  browserName,
}) => {
  test.setTimeout(90_000);
  const product = await shoppingBrowserProductFixture();
  const errors: string[] = [];
  page.on("pageerror", () => errors.push("Unexpected browser error."));
  await page.goto(`/product/${product.input.slug}`);
  await page
    .getByRole("button", {
      name: `Save ${product.input.title} to favorites`,
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: `Remove ${product.input.title} from favorites`,
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("spinbutton", {
      name: `Quantity for ${product.input.title}`,
      exact: true,
    })
    .fill("2");
  const add = page.getByRole("button", { name: "Add to cart", exact: true });
  await add.click();
  const drawer = page.getByRole("dialog", { name: "Your cart", exact: true });
  await expect(drawer).toBeVisible();
  await expect(drawer.locator(".cart-unit-count")).toHaveText(
    "2 items in cart",
  );
  await expect(drawer.locator(".cart-subtotal")).toHaveText("Tk 479.98");
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
  await expect(add).toBeFocused();
  await page.goto("/cart");
  const main = page.getByRole("main");
  await expect(main.locator(".cart-unit-count")).toHaveText("2 items in cart");
  await main
    .getByLabel(`Quantity for ${product.input.title}`, { exact: true })
    .fill("3");
  await main.getByRole("button", { name: "Update cart", exact: true }).click();
  await expect(main.locator(".cart-subtotal")).toHaveText("Tk 719.97");
  await expect(page.locator(".cart-trigger .shopping-count")).toHaveText("3");
  await page.reload();
  await expect(main.locator(".cart-unit-count")).toHaveText("3 items in cart");
  const state = shoppingReplySchema.parse(
    await (await page.request.get("/api/shopping/state")).json(),
  ).state!;
  expect(
    (
      await page.request.post("/api/shopping/add", {
        headers: { origin },
        data: {
          expectedVersion: state.cartVersion,
          requestId: randomUUID(),
          variantId: product.draft.variants[0].id,
          pricePoisha: 1,
        },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/shopping/remove", {
        headers: { origin: "https://untrusted.invalid" },
        data: {
          expectedVersion: state.cartVersion,
          requestId: randomUUID(),
          variantId: product.draft.variants[0].id,
        },
      })
    ).status(),
  ).toBe(403);
  await expect(main.locator(".cart-subtotal")).toHaveText("Tk 719.97");
  if (browserName === "chromium")
    await page.screenshot({
      path: `.local/visual/shopping-cart-${randomUUID()}.png`,
      fullPage: true,
    });
  await page.goto("/favorites");
  await expect(
    page.getByRole("main").getByText("1 saved item", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: product.input.title, exact: true }),
  ).toBeVisible();
  await page.goto("/cart");
  await page
    .getByRole("main")
    .getByRole("button", {
      name: `Remove ${product.input.title} from cart`,
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your cart is empty", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".cart-trigger .shopping-count")).toHaveText("0");
  expect(errors).toEqual([]);
});

test("verified customer sign-in merges guest items and customer logout starts an isolated anonymous view", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const product = await shoppingBrowserProductFixture();
  await page.goto(`/product/${product.input.slug}`);
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Your cart", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const guestCookie = (await page.context().cookies()).find(
    (cookie) => cookie.name === shoppingCookieName,
  )!;
  const input = {
    name: "Shopping browser customer",
    email: randomUUID() + "@test.invalid",
    password: randomBytes(24).toString("base64url"),
  };
  expect(
    (
      await page.request.post("/api/customer-auth/register", {
        headers: { origin },
        data: input,
      })
    ).status(),
  ).toBe(200);
  const link = await customerMailLink(input.email, "verify");
  expect(
    (
      await page.request.post("/api/customer-auth/verify-email", {
        headers: { origin },
        data: { token: new URL(link).hash.slice(1) },
      })
    ).status(),
  ).toBe(200);
  await page.goto("/sign-in");
  await expect(
    page.getByRole("form", { name: "Customer sign in", exact: true }),
  ).toBeVisible();
  // Avoid credential-bearing fill call logs while exercising the actual customer form submit.
  await page.evaluate((values) => {
    const form = document.querySelector('form[aria-label="Customer sign in"]');
    const email = form?.querySelector('input[name="email"]');
    const password = form?.querySelector('input[name="password"]');
    if (
      !(email instanceof HTMLInputElement) ||
      !(password instanceof HTMLInputElement)
    )
      throw new Error("Customer form is unavailable.");
    email.value = values.email;
    password.value = values.password;
  }, input);
  await page
    .getByRole("form", { name: "Customer sign in", exact: true })
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/cart");
  await expect(page.getByRole("main").locator(".cart-unit-count")).toHaveText(
    "1 item in cart",
  );
  const old = await browser.newContext({
    baseURL: origin,
    ignoreHTTPSErrors: true,
  });
  try {
    await old.addCookies([guestCookie]);
    const stale = shoppingReplySchema.parse(
      await (await old.request.get("/api/shopping/state")).json(),
    );
    expect(stale.state?.units).toBe(0);
    await page.goto("/account");
    await page
      .getByRole("main")
      .getByRole("button", { name: "Sign out", exact: true })
      .click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.goto("/cart");
    await expect(
      page.getByRole("heading", { name: "Your cart is empty", exact: true }),
    ).toBeVisible();
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === shoppingCookieName,
      ),
    ).toBe(false);
  } finally {
    await old.close();
  }
});

test("favorites require a deliberate variant and safely retry a failed initial list read", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const product = await shoppingBrowserProductFixture({
    variants: 2,
  });
  await page.route("**/api/shopping/state", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ok: false,
        error: "Simulated list read failure.",
      }),
    }),
  );
  await page.goto("/cart");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Simulated list read failure",
  );
  await page.unroute("**/api/shopping/state");
  await page
    .getByRole("main")
    .getByRole("button", { name: "Try again", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your cart is empty", exact: true }),
  ).toBeVisible();
  const response = await page.request.post("/api/shopping/favorite-save", {
    headers: { origin },
    data: { expectedVersion: 0, productId: product.id },
  });
  expect(response.status()).toBe(200);
  await page.goto("/favorites");
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: "Choose options", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("main")
    .getByRole("link", { name: "Choose options", exact: true })
    .click();
  await page.getByRole("radio", { name: "Option 2", exact: true }).check();
  await page
    .getByRole("button", { name: "Save this option to favorites", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Save this option to favorites",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto("/favorites");
  await page
    .getByRole("button", { name: "Add all to cart", exact: true })
    .click();
  const drawer = page.getByRole("dialog", { name: "Your cart", exact: true });
  await expect(drawer.getByText("Option 2", { exact: true })).toBeVisible();
  await expect(drawer.locator(".cart-unit-count")).toHaveText("1 item in cart");
});
