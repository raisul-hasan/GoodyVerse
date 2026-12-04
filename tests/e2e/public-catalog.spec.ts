import { expect, test } from "@playwright/test";

test("catalog filters reject invalid input and mobile navigation remains keyboard usable", async ({
  page,
  request,
}) => {
  for (const route of [
    "/product/no-such-published-product",
    "/category/no-such-published-category",
    "/collections/no-such-published-collection",
  ])
    expect((await request.get(route)).status()).toBe(404);
  await page.goto("/shop?minPrice=5.00&maxPrice=1.00");
  await expect(
    page.getByRole("heading", {
      name: "Check the catalog filters",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/shop?q=first&q=second");
  await expect(
    page.getByRole("heading", {
      name: "Check the catalog filters",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/search");
  await expect(
    page.getByText("Enter a search to see matching books and stationery.", {
      exact: true,
    }),
  ).toBeVisible();
  if ((page.viewportSize()?.width ?? 1280) < 1024) {
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("dialog", { name: "Shop menu", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
