import { expect, test } from "@playwright/test";

test("storefront works with keyboard, mobile and reduced motion", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") failures.push(message.text());
  });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Goody Verse — Books & stationery");
  await expect(
    page.getByRole("main").getByRole("heading", { level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText(
    "Catalog preview. Ordering will open later.",
  );
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to main content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBe(true);
  expect(failures).toEqual([]);
});

test("unknown pages offer a working recovery link", async ({ page }) => {
  const response = await page.goto("/page-that-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Return to Goody Verse" }).click();
  await expect(
    page.getByRole("main").getByRole("heading", { level: 1 }),
  ).toBeVisible();
});

test("privileged and commerce routes are not exposed by scaffolding", async ({
  request,
}) => {
  for (const path of ["/admin", "/admin/products"]) {
    const admin = await request.get(path, { maxRedirects: 0 });
    expect([303, 307].includes(admin.status())).toBe(true);
    expect(admin.headers().location?.endsWith("/sign-in/admin")).toBe(true);
  }
  const account = await request.get("/account", { maxRedirects: 0 });
  expect([303, 307].includes(account.status())).toBe(true);
  expect(account.headers().location?.endsWith("/sign-in")).toBe(true);
  for (const route of ["/checkout", "/dev/components"]) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});

test("unfinished site is excluded from indexing", async ({ request, page }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Disallow: /");
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
});
