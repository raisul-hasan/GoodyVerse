import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { commerceLegalFixture } from "../helpers/commerce";
import { readPublishedPolicy } from "../../src/server/commerce/settings";
import { readPublishedDeliveryArea } from "../../src/server/delivery/public";
import { publishDeliveryZone } from "../../src/server/delivery/admin";

test("administrator drafts, previews and publishes actual checkout policy and delivery areas through guarded forms", async ({
  page,
  browserName,
}) => {
  test.setTimeout(120000);
  const actor = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, actor);
  await enrollThroughApi(page);
  const database = browserTestDatabase();
  const session = await database.session.findFirstOrThrow({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  const legal = await commerceLegalFixture(database, session.id);
  const errors: string[] = [];
  const storefront = await page.context().newPage();
  storefront.on("pageerror", () => errors.push("Public page runtime error"));
  storefront.on("console", (message) => {
    if (message.type() === "error") {
      let route = "other";
      try {
        const path = new URL(message.location().url).pathname;
        route = path.startsWith("/api/media/")
          ? "media"
          : path.startsWith("/api/shopping/")
            ? "shopping"
            : "other";
      } catch {}
      const status =
        /\b(400|401|403|404|429|500|503)\b/.exec(message.text())?.[1] ??
        "unknown";
      errors.push(`Public browser console error (${route}; ${status})`);
    }
  });
  page.on("pageerror", () => errors.push("Page runtime error"));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("Browser console error");
  });
  try {
    const previous = await readPublishedPolicy(database);
    await page.goto("/admin/commerce");
    await expect(
      page.getByRole("heading", { name: "Checkout policy", exact: true }),
    ).toBeVisible();
    const number = page.getByLabel("First order number", { exact: true });
    if (await number.isDisabled()) await expect(number).toHaveValue("1000");
    else await number.fill("1000");
    await page
      .getByLabel("Product VAT treatment", { exact: true })
      .selectOption("none");
    await page.getByLabel("VAT rate (%)", { exact: true }).fill("0");
    await page
      .getByLabel("Delivery VAT treatment", { exact: true })
      .selectOption("none");
    await page
      .getByLabel("Maximum open COD orders per phone", { exact: true })
      .fill("2");
    await page
      .getByLabel("High-value COD rule", { exact: true })
      .selectOption("none");
    await page
      .getByLabel("High-value COD threshold (Tk)", { exact: true })
      .fill("");
    await page
      .getByLabel("Published terms page", { exact: true })
      .selectOption(legal.termsPageId);
    await page
      .getByLabel("Published returns page", { exact: true })
      .selectOption(legal.returnsPageId);
    await page
      .getByLabel(
        "A person will confirm first-time COD orders by phone before confirmation",
        { exact: true },
      )
      .check();
    await page
      .getByRole("button", { name: "Save checkout draft", exact: true })
      .click();
    await expect(
      page.getByText(
        "Checkout policy draft saved. Public rules are unchanged.",
        { exact: true },
      ),
    ).toBeVisible();
    expect((await readPublishedPolicy(database))?.revisionId ?? null).toBe(
      previous?.revisionId ?? null,
    );
    await page.getByText("Preview the saved draft", { exact: true }).click();
    await expect(page.getByText("GV-1000", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Publish checkout policy", exact: true })
      .click();
    await page
      .getByRole("dialog", {
        name: "Publish this saved checkout policy?",
        exact: true,
      })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.getByText("Checkout policy published.", { exact: true }),
    ).toBeVisible();
    const policy = await readPublishedPolicy(database);
    expect(policy?.legalCurrent).toBe(true);
    expect(policy?.data.codOpenOrderLimit).toBe(2);
    expect(policy?.revisionId).not.toBe(previous?.revisionId);

    const run = randomUUID().slice(0, 8),
      name = "Browser zone " + run,
      division = "Division " + run;
    await page
      .getByRole("link", { name: "Delivery areas", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Delivery zones", exact: true }),
    ).toBeVisible();
    await page.getByLabel("Zone name", { exact: true }).fill(name);
    await page.getByLabel("Delivery fee (Tk)", { exact: true }).fill("65.25");
    await page.getByLabel("Minimum delivery days", { exact: true }).fill("1");
    await page.getByLabel("Maximum delivery days", { exact: true }).fill("3");
    await page
      .getByLabel("Cash on delivery available", { exact: true })
      .selectOption("yes");
    await page
      .getByRole("button", { name: "Add delivery area", exact: true })
      .click();
    const area = page.getByRole("group", {
      name: "Delivery area 1",
      exact: true,
    });
    await area.getByLabel("Division", { exact: true }).fill(division);
    await area.getByLabel("District", { exact: true }).fill("Fixture district");
    await area.getByLabel("Area", { exact: true }).fill("Fixture area");
    await page
      .getByRole("button", { name: "Save delivery draft", exact: true })
      .click();
    await expect(
      page.getByText(
        "Delivery zone draft saved. Public delivery rules are unchanged.",
        { exact: true },
      ),
    ).toBeVisible();
    const link = page.getByRole("link", { name, exact: true });
    const href = await link.getAttribute("href");
    if (!href) throw new Error("Saved delivery link missing.");
    const id = new URL(href, "https://127.0.0.1:3100").searchParams.get("edit");
    if (!id) throw new Error("Saved delivery identifier missing.");
    expect(
      await database.deliveryArea.count({
        where: { zoneId: id, isActive: true },
      }),
    ).toBe(0);
    await page
      .getByText("Preview the saved delivery draft", { exact: true })
      .click();
    await expect(page.getByText("Tk 65.25", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Publish delivery zone", exact: true })
      .click();
    await page
      .getByRole("dialog", {
        name: "Publish this saved delivery zone?",
        exact: true,
      })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.getByText("Delivery zone published.", { exact: true }),
    ).toBeVisible();
    const published = await database.deliveryArea.findFirstOrThrow({
      where: { zoneId: id, isActive: true },
    });
    expect(
      (await readPublishedDeliveryArea(published.id, database)).data.feePoisha,
    ).toBe(6525);
    // Exercise shared public footer readiness without depending on retained DB-only catalog image fixtures.
    await storefront.goto("/track-order");
    await expect(storefront.getByRole("contentinfo")).toContainText(
      "Cash on delivery is available for eligible delivery areas.",
    );
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ["charcoal", "paper-pine"]) {
        await page.emulateMedia({
          reducedMotion: theme === "charcoal" ? "no-preference" : "reduce",
        });
        await page
          .locator("html")
          .evaluate(
            (node, value) => node.setAttribute("data-theme", value),
            theme,
          );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        if (browserName === "chromium")
          await page.screenshot({
            path:
              ".local/visual/commerce-delivery-" +
              theme +
              "-" +
              width +
              "-" +
              run +
              ".png",
            fullPage: true,
          });
      }
    }
    await page
      .getByRole("button", { name: "Archive delivery zone", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Archive this delivery zone?", exact: true })
      .getByRole("button", { name: "Confirm archive", exact: true })
      .click();
    await expect(
      page.getByText(
        "Delivery zone archived. Existing orders keep their original delivery details.",
        { exact: true },
      ),
    ).toBeVisible();
    expect(
      await database.deliveryArea.findUnique({ where: { id: published.id } }),
    ).not.toBeNull();
    expect(
      await database.deliveryArea.count({
        where: { zoneId: id, isActive: true },
      }),
    ).toBe(0);
    await page
      .getByRole("button", { name: "New delivery zone", exact: true })
      .click();
    await expect(page.getByLabel("Zone name", { exact: true })).toHaveValue("");
    // Reopen only this technical fixture through its guard, so footer checks also work on an empty CI database.
    const archivedVersion = await database.deliveryZone.findUniqueOrThrow({
      where: { id },
      select: { version: true },
    });
    await publishDeliveryZone(
      session.id,
      { id, version: archivedVersion.version, operation: "publish" },
      database,
    );
    await page.goto("/admin/commerce");
    await page
      .getByRole("button", { name: "Unpublish checkout policy", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Unpublish checkout policy?", exact: true })
      .getByRole("button", { name: "Confirm unpublish", exact: true })
      .click();
    await expect(
      page.getByText(
        "Checkout policy unpublished. New orders are unavailable until it is published again.",
        { exact: true },
      ),
    ).toBeVisible();
    await storefront.reload();
    await expect(storefront.getByRole("contentinfo")).toContainText(
      "New orders are currently unavailable.",
    );
    await page
      .getByRole("button", { name: "Publish checkout policy", exact: true })
      .click();
    await page
      .getByRole("dialog", {
        name: "Publish this saved checkout policy?",
        exact: true,
      })
      .getByRole("button", { name: "Confirm publish", exact: true })
      .click();
    await expect(
      page.getByText("Checkout policy published.", { exact: true }),
    ).toBeVisible();
    await storefront.reload();
    await expect(storefront.getByRole("contentinfo")).toContainText(
      "Cash on delivery is available for eligible delivery areas.",
    );
    for (const theme of ["charcoal", "paper-pine"]) {
      await storefront.setViewportSize({
        width: theme === "charcoal" ? 360 : 1280,
        height: 900,
      });
      await storefront
        .locator("html")
        .evaluate(
          (node, value) => node.setAttribute("data-theme", value),
          theme,
        );
      expect(
        await storefront.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (browserName === "chromium")
        await storefront.screenshot({
          path: `.local/visual/commerce-footer-${theme}-${run}.png`,
          fullPage: true,
        });
    }
    expect(errors).toEqual([]);
  } finally {
    await storefront.close();
    await page.goto("about:blank").catch(() => undefined);
  }
});
