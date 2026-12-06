import { test, expect } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import {
  browserTestDatabase,
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
} from "../helpers/accounts";
import { commerceCheckoutFixture } from "../helpers/commerce";
import { shoppingBrowserProductFixture } from "../helpers/shopping";
import { quoteCheckout, createCodOrder } from "../../src/server/orders/create";
import { customerMailLink } from "../helpers/customer-mail";
import { orderCookie } from "../../src/server/checkout/cookies";
const origin = "https://127.0.0.1:3100";
test("administrator fulfils the real COD order through guarded forms and records cash only after delivery", async ({
  page,
}) => {
  test.setTimeout(120000);
  const actor = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, actor);
  await enrollThroughApi(page);
  const database = browserTestDatabase(),
    f = await commerceCheckoutFixture(database),
    quote = await quoteCheckout(database, f.owner, f.input, f.pepper),
    created = await createCodOrder(
      database,
      f.owner,
      {
        ...f.input,
        requestId: randomUUID(),
        quoteDigest: quote.quoteDigest,
        quoteIssuedAt: quote.quoteIssuedAt,
      },
      f.pepper,
      null,
    );
  const errors: string[] = [];
  page.on("pageerror", () => errors.push("Page runtime error"));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("Browser console error");
  });
  async function apply(label: string, success = true) {
    await page.getByRole("button", { name: label, exact: true }).click();
    if (success)
      await page
        .getByRole("dialog", { name: label + "?", exact: true })
        .evaluate((node) => {
          node.setAttribute("data-commerce-order-flow", "active");
          node.removeAttribute("data-commerce-close-observed");
          node.addEventListener(
            "close",
            () =>
              queueMicrotask(() =>
                node.setAttribute("data-commerce-close-observed", "true"),
              ),
            { once: true },
          );
        });
    await page
      .getByRole("dialog", { name: label + "?", exact: true })
      .getByRole("button", { name: "Confirm action", exact: true })
      .click();
    if (success) {
      await expect(
        page.locator('dialog[data-commerce-order-flow="active"]'),
      ).toHaveAttribute("data-commerce-close-observed", "true");
      await expect(
        page.getByRole("dialog", { name: label + "?", exact: true }),
      ).not.toBeVisible();
    }
  }
  try {
    await page.goto(`/admin/orders/${created.orderId}`);
    await apply("Confirm order", false);
    await expect(
      page
        .getByRole("dialog", { name: "Confirm order?", exact: true })
        .getByRole("alert"),
    ).toContainText("human phone confirmation");
    await page.keyboard.press("Escape");
    await page
      .getByLabel("I completed the phone confirmation with the buyer", {
        exact: true,
      })
      .check();
    await apply("Confirm order");
    await expect(
      page.getByText("Saved version: 1", { exact: true }),
    ).toBeVisible();
    await apply("Mark packed");
    await expect(
      page.getByText("Saved version: 2", { exact: true }),
    ).toBeVisible();
    await page.getByLabel("Carrier", { exact: true }).fill("Technical carrier");
    await page
      .getByLabel("Tracking reference", { exact: true })
      .fill("TECH-" + randomUUID());
    await expect(page.getByLabel("Carrier", { exact: true })).toHaveValue(
      "Technical carrier",
    );
    await apply("Mark shipped");
    await expect(
      page.getByText("Saved version: 3", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Cancel order", exact: true }),
    ).toHaveCount(0);
    await apply("Mark delivered");
    await expect(
      page.getByText("Saved version: 4", { exact: true }),
    ).toBeVisible();
    const collectionReference = "TECH-CASH-" + randomUUID();
    await page
      .getByLabel("Cash collection reference", { exact: true })
      .fill(collectionReference);
    await expect(
      page.getByLabel("Cash collection reference", { exact: true }),
    ).toHaveValue(collectionReference);
    await apply("Record COD cash");
    await expect(
      page.getByRole("heading", {
        name: "Recorded cash collection",
        exact: true,
      }),
    ).toBeVisible();
    const order = await database.order.findUniqueOrThrow({
      where: { id: created.orderId },
      include: {
        payment: true,
        events: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
      },
    });
    expect(order).toMatchObject({
      status: "delivered",
      paymentStatus: "cash_collected",
      version: 5,
    });
    expect(order.payment?.status).toBe("cash_collected");
    expect(order.events.map((event) => event.kind)).toEqual([
      "created",
      "confirmed",
      "packed",
      "shipped",
      "delivered",
      "cash_collected",
    ]);
    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "Recorded cash collection",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Back to orders", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Orders", exact: true }),
    ).toBeVisible();
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    expect(errors).toEqual([]);
  } finally {
    await page.goto("about:blank").catch(() => undefined);
  }
});

test("verified customer explicitly claims its browser guest order, manages saved addresses and cancels only an eligible order", async ({
  page,
  browserName,
}) => {
  test.setTimeout(120000);
  const database = browserTestDatabase(),
    f = await commerceCheckoutFixture(database),
    customer = {
      name: "Commerce account fixture",
      email: randomUUID() + "@test.invalid",
      password: randomBytes(24).toString("base64url"),
    };
  const input = {
      ...f.input,
      contact: { ...f.input.contact, email: customer.email },
    },
    quote = await quoteCheckout(database, f.owner, input, f.pepper),
    created = await createCodOrder(
      database,
      f.owner,
      {
        ...input,
        requestId: randomUUID(),
        quoteDigest: quote.quoteDigest,
        quoteIssuedAt: quote.quoteIssuedAt,
      },
      f.pepper,
      null,
    );
  await page.context().addCookies([
    {
      name: "__Host-goody-verse-order",
      value: created.guest!.token,
      url: origin,
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  const errors: string[] = [];
  page.on("pageerror", () => errors.push("Page runtime error"));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("Browser console error");
  });
  try {
    expect(
      (
        await page.request.post("/api/customer-auth/register", {
          headers: { origin },
          data: customer,
        })
      ).status(),
    ).toBe(200);
    const link = await customerMailLink(customer.email, "verify");
    await page.goto("/sign-in");
    await page.evaluate((destination) => {
      window.location.href = destination;
    }, link);
    await page
      .getByRole("button", { name: "Verify my email", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Email verified");
    expect(
      (
        await page.request.post("/api/customer-auth/sign-in", {
          headers: { origin },
          data: { email: customer.email, password: customer.password },
        })
      ).status(),
    ).toBe(200);
    await page.goto("/account");
    await expect(
      page.getByRole("heading", {
        name: "Hello, " + customer.name,
        exact: true,
      }),
    ).toBeVisible();
    const row = await database.order.findUniqueOrThrow({
      where: { id: created.orderId },
    });
    await page
      .getByRole("button", {
        name: `Add ${row.number} to my account`,
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", {
        name: `Add ${row.number} to my account`,
        exact: true,
      }),
    ).toHaveCount(0);
    await page
      .getByRole("navigation", { name: "Your account", exact: true })
      .getByRole("link", { name: "Orders", exact: true })
      .click();
    await page
      .getByRole("link", { name: `View order ${row.number}`, exact: true })
      .click();
    await page
      .getByRole("button", { name: "Cancel order", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Cancel this order?", exact: true })
      .getByRole("button", { name: "Confirm cancellation", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Cancel order", exact: true }),
    ).toHaveCount(0);
    expect(
      (await database.order.findUniqueOrThrow({ where: { id: row.id } }))
        .status,
    ).toBe("cancelled");
    await page
      .getByRole("navigation", { name: "Your account", exact: true })
      .getByRole("link", { name: "Addresses", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Add address", exact: true })
      .click();
    const form = page.getByRole("form", {
      name: "Add saved address",
      exact: true,
    });
    await form
      .getByLabel("Address label", { exact: true })
      .fill("Technical home");
    await form
      .getByLabel("Recipient name", { exact: true })
      .fill(customer.name);
    await form
      .getByLabel("Mobile number", { exact: true })
      .fill(f.input.contact.phone);
    await form
      .getByLabel("Division", { exact: true })
      .selectOption(f.zone.data.areas[0].division);
    await form
      .getByLabel("District", { exact: true })
      .selectOption(f.zone.data.areas[0].district);
    await form
      .getByLabel("Delivery area", { exact: true })
      .selectOption(f.area.id);
    await form
      .getByLabel("Street and delivery address", { exact: true })
      .fill("Technical saved address");
    await form
      .getByLabel("Make this my default delivery address", { exact: true })
      .check();
    await form
      .getByRole("button", { name: "Save address", exact: true })
      .click();
    await expect(
      page.getByText("Address saved.", { exact: true }),
    ).toBeVisible();
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ["charcoal", "paper-pine"]) {
        await page
          .locator("html")
          .evaluate(
            (node, value) => node.setAttribute("data-theme", value),
            theme,
          );
        await page.emulateMedia({
          reducedMotion: theme === "charcoal" ? "no-preference" : "reduce",
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
    }
    await page
      .getByRole("navigation", { name: "Your account", exact: true })
      .getByRole("link", { name: "Overview", exact: true })
      .click();
    await expect(
      page.locator(".account-section").filter({
        has: page.getByRole("heading", {
          name: "Delivery address",
          exact: true,
        }),
      }),
    ).toContainText("Technical saved address");
    if (browserName === "chromium")
      await page.screenshot({
        path: `.local/visual/commerce-account-${randomUUID()}.png`,
        fullPage: true,
        mask: [
          page.locator(".account-sidebar header"),
          page.getByRole("heading", {
            name: "Hello, " + customer.name,
            exact: true,
          }),
          page.locator(".account-section").filter({
            has: page.getByRole("heading", {
              name: "Delivery address",
              exact: true,
            }),
          }),
          page.locator(".account-section").filter({
            has: page.getByRole("heading", {
              name: "Account details",
              exact: true,
            }),
          }),
        ],
      });
    const purchase = await shoppingBrowserProductFixture();
    await page.goto(`/product/${purchase.input.slug}`);
    await page
      .getByRole("button", { name: "Add to cart", exact: true })
      .click();
    const drawer = page.getByRole("dialog", { name: "Your cart", exact: true });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    await page.goto("/checkout");
    const account = await database.user.findUniqueOrThrow({
      where: { email: customer.email },
      select: { id: true },
    });
    const savedAddress = await database.customerAddress.findFirstOrThrow({
      where: { userId: account.id, label: "Technical home", archivedAt: null },
    });
    await page
      .getByLabel("Use a saved address", { exact: true })
      .selectOption(savedAddress.id);
    await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
      customer.name,
    );
    await expect(
      page.getByLabel("Street and delivery address", { exact: true }),
    ).toHaveValue("Technical saved address");
    await expect(
      page.getByLabel("Email (optional for guests)", { exact: true }),
    ).toHaveValue(customer.email);
    await expect(
      page.getByLabel("Email (optional for guests)", { exact: true }),
    ).toHaveAttribute("readonly", "");
    await page
      .getByLabel(
        "I agree to the published terms and returns policy, available in the final review",
        { exact: true },
      )
      .check();
    await page
      .getByRole("button", { name: "Review final total", exact: true })
      .click();
    await expect(
      page.getByRole("complementary", {
        name: "Final order review",
        exact: true,
      }),
    ).toContainText("Tk 299.99");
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
    const customerOrderId = page.url().split("/").at(-1)!;
    const customerOrder = await database.order.findUniqueOrThrow({
      where: { id: customerOrderId },
    });
    expect(customerOrder.userId).toBe(account.id);
    expect(customerOrder.guestSessionId).toBeNull();
    expect(customerOrder.addressSnapshot).toMatchObject({
      addressLine: "Technical saved address",
    });
    await page.goto("/account/addresses");
    await page
      .getByRole("button", { name: "Archive Technical home", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Archive this address?", exact: true })
      .getByRole("button", { name: "Confirm archive", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "No saved addresses", exact: true }),
    ).toBeVisible();
    expect(
      (
        await database.order.findUniqueOrThrow({
          where: { id: customerOrderId },
        })
      ).addressSnapshot,
    ).toEqual(customerOrder.addressSnapshot);
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === orderCookie(null).split("=")[0],
      ),
    ).toBe(false);
    expect(errors).toEqual([]);
  } finally {
    await page.goto("about:blank").catch(() => undefined);
  }
});
