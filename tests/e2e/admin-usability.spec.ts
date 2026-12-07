import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
} from "../helpers/accounts";
test.use({ trace: "off" });
test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus) await page.goto("about:blank");
});
async function enterAdmin(page: Page) {
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Shop administration", exact: true }),
  ).toBeVisible();
}
test("grouped admin navigation stays usable on desktop and mobile without shop chrome", async ({
  page,
}) => {
  await enterAdmin(page);
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(
      error.message
        .replace(/https?:\/\/[^\s]+/g, (value) => {
          try {
            return new URL(value).pathname;
          } catch {
            return "[url]";
          }
        })
        .slice(0, 300),
    ),
  );
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("console-error");
  });
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.locator(".site-header")).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "What would you like to work on?",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Add product", exact: true }),
  ).toBeVisible();
  const mobile = (page.viewportSize()?.width ?? 1280) < 1024;
  if (mobile) {
    await page.getByRole("button", { name: "Admin menu", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "Admin navigation", exact: true }),
    ).toBeVisible();
  }
  const navigation = page.getByRole("navigation", {
    name: "Administration",
    exact: true,
  });
  await expect(
    navigation.getByRole("link", { name: "Overview", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  for (const group of ["Catalog", "Website", "Operations", "Administration"])
    await expect(
      navigation.getByRole("heading", { name: group, exact: true }),
    ).toBeVisible();
  await navigation.getByRole("link", { name: "Products", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(
    page.getByRole("heading", { name: "Products", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Find a title or SKU", { exact: true }),
  ).toBeVisible();
  if (mobile) {
    await expect(
      page.getByRole("dialog", { name: "Admin navigation", exact: true }),
    ).not.toBeVisible();
    const trigger = page.getByRole("button", {
      name: "Admin menu",
      exact: true,
    });
    await trigger.click();
    await expect(
      navigation.getByRole("link", { name: "Products", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  } else
    await expect(
      navigation.getByRole("link", { name: "Products", exact: true }),
    ).toHaveAttribute("aria-current", "page");
  const noMatch = "admin-no-matches-" + randomUUID();
  await page.getByLabel("Find a title or SKU", { exact: true }).fill(noMatch);
  await page
    .getByRole("button", { name: "Search products", exact: true })
    .click();
  await expect(
    page.getByText("No matching records.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Add product", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/media");
  await page
    .getByLabel("Search image descriptions", { exact: true })
    .fill(noMatch);
  await expect(
    page.getByRole("heading", { name: "No matching images", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Upload image", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("/shop");
  await expect(page.locator(".site-header")).toBeVisible();
  await expect(page.locator("[data-admin-workspace]")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("product editor review action preserves unsaved values and existing publication guard", async ({
  page,
}) => {
  await enterAdmin(page);
  await page.goto("/admin/products/new");
  await page.getByRole("button", { name: "Start draft", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  const title = "Admin usability draft";
  await page.getByLabel("Title", { exact: true }).fill(title);
  await expect(
    page.locator(".admin-editor-state").filter({ hasText: "Unsaved changes" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Review & publish", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Publication", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("button", { name: "Publish product", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Preview saved draft", exact: true }),
  ).toBeDisabled();
  await page.getByRole("tab", { name: "Details", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(title);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page
    .getByRole("button", { name: "Review & publish", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Publish product", exact: true }),
  ).toBeEnabled();
  await page.getByRole("tab", { name: "Details", exact: true }).click();
  await page.setViewportSize({ width: 768, height: 800 });
  await page.evaluate(() => window.scrollTo(0, 1000));
  await expect(page.locator(".admin-editor-actions")).toBeInViewport();
  expect(
    await page.evaluate(() => {
      const actions = document
        .querySelector(".admin-editor-actions")
        ?.getBoundingClientRect();
      const header = document
        .querySelector(".admin-topbar")
        ?.getBoundingClientRect();
      return Boolean(actions && header && actions.top >= header.bottom);
    }),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
