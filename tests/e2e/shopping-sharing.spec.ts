import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { browserTestDatabase } from "../helpers/accounts";
import { shoppingBrowserProductFixture } from "../helpers/shopping";
import { archiveProduct } from "../../src/server/catalog/publication";
test.use({ trace: "off" });
test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await page.goto("about:blank").catch(() => undefined);
});
const origin = "https://127.0.0.1:3100";
test("shared favorites reveal only current publications and allow recipient-owned cart additions, then revoke", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const product = await shoppingBrowserProductFixture();
  expect(
    (
      await page.request.post("/api/shopping/favorite-save", {
        headers: { origin },
        data: { expectedVersion: 0, productId: product.id },
      })
    ).status(),
  ).toBe(200);
  await page.goto("/favorites");
  await page.getByRole("button", { name: "Share list", exact: true }).click();
  const field = page.getByLabel("Private shared favorites link", {
    exact: true,
  });
  await expect(field).toBeVisible();
  const link = await field.inputValue();
  expect(Boolean(new URL(link).hash)).toBe(true);
  const recipient = await browser.newContext({
    baseURL: origin,
    ignoreHTTPSErrors: true,
  });
  try {
    const visitor = await recipient.newPage();
    async function openShared() {
      await visitor.goto("/");
      await visitor.evaluate((destination) => {
        window.location.href = destination;
      }, link);
      await expect(
        visitor.getByRole("heading", { name: "Shared favorites", exact: true }),
      ).toBeVisible();
      await expect
        .poll(() => visitor.evaluate(() => location.hash === ""))
        .toBe(true);
    }
    await openShared();
    await expect(
      visitor
        .getByRole("main")
        .getByText("1 published item in this read-only list.", { exact: true }),
    ).toBeVisible();
    expect(
      (await visitor.getByRole("main").innerText()).includes(
        product.actor.email!,
      ),
    ).toBe(false);
    await expect(
      visitor.getByRole("main").getByRole("button", { name: /from favorites/ }),
    ).toHaveCount(0);
    await visitor
      .getByRole("main")
      .getByRole("button", { name: "Add to cart", exact: true })
      .click();
    await expect(
      visitor
        .getByRole("dialog", { name: "Your cart", exact: true })
        .locator(".cart-unit-count"),
    ).toHaveText("1 item in cart");
    const ownerState = await page.request.get("/api/shopping/state");
    const ownerBody = (await ownerState.json()) as { state: { units: number } };
    expect(ownerBody.state.units).toBe(0);
    await archiveProduct(
      product.session.id,
      { id: product.id, version: product.version },
      browserTestDatabase(),
    );
    await openShared();
    await expect(
      visitor
        .getByRole("main")
        .getByText(
          "No published items are currently available in this shared list.",
          { exact: true },
        ),
    ).toBeVisible();
    expect(
      (await visitor.getByRole("main").innerText()).includes(
        product.input.title,
      ),
    ).toBe(false);
    await page.evaluate(() => {
      const channel = new BroadcastChannel("goody-verse-shopping");
      channel.postMessage("viewer-changed");
      channel.close();
    });
    await expect(field).toHaveCount(0); // Raw capabilities never survive a viewer transition.
    await page
      .getByRole("button", { name: "Stop sharing", exact: true })
      .click();
    await expect(
      page.getByLabel("Private shared favorites link", { exact: true }),
    ).toHaveCount(0);
    await openShared();
    await expect(visitor.getByRole("main").getByRole("alert")).toContainText(
      "unavailable or has expired",
    );
    const html = await (await page.request.get("/favorites/shared")).text();
    expect(html.includes(new URL(link).hash.slice(1))).toBe(false);
  } finally {
    await recipient.close();
  }
});

test("cart and favorites stay private, keyboard accessible and fit both themes at three widths", async ({
  page,
  browserName,
}) => {
  test.setTimeout(90_000);
  const product = await shoppingBrowserProductFixture();
  expect(
    (
      await page.request.post("/api/shopping/add", {
        headers: { origin },
        data: {
          expectedVersion: 0,
          requestId: randomUUID(),
          variantId: product.draft.variants[0].id,
        },
      })
    ).status(),
  ).toBe(200);
  const state = (await (
    await page.request.get("/api/shopping/state")
  ).json()) as { state: { wishlistVersion: number } };
  expect(
    (
      await page.request.post("/api/shopping/favorite-save", {
        headers: { origin },
        data: {
          expectedVersion: state.state.wishlistVersion,
          productId: product.id,
        },
      })
    ).status(),
  ).toBe(200);
  for (const path of ["/cart", "/favorites", "/favorites/shared"]) {
    const reply = await page.request.get(path);
    expect(reply.status()).toBe(200);
    expect(reply.headers()["cache-control"].includes("no-store")).toBe(true);
    expect(reply.headers()["referrer-policy"]).toBe("no-referrer");
  }
  for (const path of ["/cart", "/favorites"]) {
    await page.goto(path);
    await expect(
      page
        .getByRole("main")
        .locator(path === "/cart" ? ".cart-unit-count" : ".product-card"),
    ).toBeVisible();
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ["charcoal", "paper-pine"]) {
        await page.emulateMedia({
          reducedMotion: theme === "charcoal" ? "no-preference" : "reduce",
        });
        await page
          .locator("html")
          .evaluate(
            (element, name) => element.setAttribute("data-theme", name),
            theme,
          );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        if (browserName === "chromium") {
          await page.evaluate(async () => {
            await document.fonts.ready;
          });
          await page.screenshot({
            path: `.local/visual/shopping-${path.slice(1)}-${theme}-${width}-${randomUUID()}.png`,
            fullPage: true,
          });
        }
      }
    }
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", {
    name: "Shop menu",
    exact: true,
    includeHidden: true,
  });
  // Native close visibility precedes its queued close event. Observe that event
  // before handing keyboard focus to a different trigger.
  await menu.evaluate((dialog) => {
    dialog.addEventListener(
      "close",
      () =>
        queueMicrotask(() => {
          dialog.setAttribute("data-close-observed", "true");
        }),
      { once: true },
    );
  });
  await page
    .getByRole("dialog", { name: "Shop menu", exact: true })
    .getByRole("link", { name: "Your favorites", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Shop menu", exact: true }),
  ).not.toBeVisible();
  await expect(menu).toHaveAttribute("data-close-observed", "true");
  await expect(
    page.getByRole("button", { name: "Menu", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Your cart", exact: true }).focus();
  await expect(
    page.getByRole("button", { name: "Your cart", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Your cart", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Your cart", exact: true }),
  ).toBeFocused();
});
