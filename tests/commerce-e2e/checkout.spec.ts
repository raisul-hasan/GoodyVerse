import { test, expect } from "@playwright/test";
import { randomInt, randomUUID } from "node:crypto";
import { browserTestDatabase } from "../helpers/accounts";
import { shoppingBrowserProductFixture } from "../helpers/shopping";
import {
  commercePolicyFixture,
  commerceZoneFixture,
} from "../helpers/commerce";
import { orderGuestCookieName } from "../../src/server/commerce/policy";
const origin = "https://127.0.0.1:3100";
test("guest reviews the actual final total, places COD once and opens only its protected confirmation", async ({
  page,
  browser,
  browserName,
}) => {
  test.setTimeout(90000);
  const product = await shoppingBrowserProductFixture(),
    database = browserTestDatabase();
  await commercePolicyFixture(database, product.session.id);
  const zone = await commerceZoneFixture(database, product.session.id);
  const errors: string[] = [];
  page.on("pageerror", () => errors.push("Page runtime error"));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("Browser console error");
  });
  try {
    await page.goto(`/product/${product.input.slug}`);
    await page
      .getByRole("button", { name: "Add to cart", exact: true })
      .click();
    const drawer = page.getByRole("dialog", { name: "Your cart", exact: true });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    await page.goto("/cart");
    await page
      .getByRole("main")
      .getByRole("link", { name: "Continue to checkout", exact: true })
      .click();
    const form = page.getByRole("form", {
      name: "Checkout details",
      exact: true,
    });
    await expect(form).toBeVisible();
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (browserName === "chromium")
      await page.screenshot({
        path: `.local/visual/commerce-checkout-empty-${randomUUID()}.png`,
        fullPage: true,
      });
    await page
      .getByLabel("Full name", { exact: true })
      .fill("Browser checkout technical fixture");
    await page
      .getByLabel("Mobile number", { exact: true })
      .fill("017" + String(randomInt(100000000)).padStart(8, "0"));
    await page
      .getByLabel("Division", { exact: true })
      .selectOption(zone.data.areas[0].division);
    await page
      .getByLabel("District", { exact: true })
      .selectOption(zone.data.areas[0].district);
    const area = await database.deliveryArea.findFirstOrThrow({
      where: { zoneId: zone.id, isActive: true },
    });
    await page
      .getByLabel("Delivery area", { exact: true })
      .selectOption(area.id);
    await page
      .getByLabel("Street and delivery address", { exact: true })
      .fill("Isolated browser technical address");
    await page
      .getByLabel(
        "I agree to the published terms and returns policy, available in the final review",
        { exact: true },
      )
      .check();
    await page
      .getByRole("button", { name: "Review final total", exact: true })
      .click();
    const review = page.getByRole("complementary", {
      name: "Final order review",
      exact: true,
    });
    await expect(review).toBeVisible();
    await expect(review).toContainText("Tk 299.99");
    await page
      .getByLabel("I reviewed the final total and delivery details", {
        exact: true,
      })
      .check();
    await page
      .getByRole("button", { name: "Place COD order", exact: true })
      .click();
    await expect(page).toHaveURL(/\/order-confirmation\/[a-f0-9-]{36}$/);
    await expect(
      page.getByRole("heading", {
        name: "Thank you for your order",
        exact: true,
      }),
    ).toBeVisible();
    const id = page.url().split("/").at(-1)!;
    const order = await database.order.findUniqueOrThrow({
      where: { id },
      include: { items: true, events: true },
    });
    expect(order.totalPoisha).toBe(29999);
    expect(order.items).toHaveLength(1);
    expect(order.events).toHaveLength(1);
    const cookie = (await page.context().cookies()).find(
      (value) => value.name === orderGuestCookieName,
    );
    expect(!!cookie).toBe(true);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.secure).toBe(true);
    const response = await page.request.get(`/order-confirmation/${id}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
    await page.reload();
    await expect(
      page.getByText(order.number, { exact: true }).first(),
    ).toBeVisible();
    const outsider = await browser.newContext({ ignoreHTTPSErrors: true });
    try {
      expect(
        (await outsider.request.get(`/order-confirmation/${id}`)).status(),
      ).toBe(404);
      expect(
        (
          await outsider.request.post("/api/orders/lookup", {
            headers: { origin },
            data: {
              number: order.number,
              phone: (order.contactSnapshot as { phone: string }).phone,
            },
          })
        ).status(),
      ).toBe(404);
    } finally {
      await outsider.close();
    }
    expect(
      (
        await page.request.post("/api/checkout/place", {
          headers: { origin: "https://untrusted.invalid" },
          data: {},
        })
      ).status(),
    ).toBe(403);
    expect(
      await database.orderItem.count({
        where: { variantId: product.draft.variants[0].id },
      }),
    ).toBe(1);
    expect(errors).toEqual([]);
  } finally {
    await page.goto("about:blank").catch(() => undefined);
  }
});
