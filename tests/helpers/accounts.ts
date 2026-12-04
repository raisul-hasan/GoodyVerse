import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { resolve } from "node:path";
import { TOTP, Secret } from "otpauth";
import { expect, type Page } from "@playwright/test";
import { getTestDatabase } from "../../src/server/db/test-client";
import { hashPassword } from "../../src/server/auth/password";
import { parseAuthConfiguration } from "../../src/server/config/env-schema";

let client: ReturnType<typeof getTestDatabase> | undefined;
export function browserTestDatabase() {
  if (!client) {
    const injected = { ...process.env };
    if (existsSync(".env.local")) loadEnvFile(".env.local");
    Object.assign(process.env, injected);
    if (process.env.APP_ENV !== "local")
      throw new Error("Browser fixtures require the local test environment.");
    if (process.env.CI !== "true") {
      const marker = JSON.parse(
        readFileSync(".local/test-postgres/owner.json", "utf8"),
      ) as Record<string, unknown>;
      const target = new URL(process.env.TEST_DATABASE_URL ?? "");
      if (
        marker.workspace !== resolve(".") ||
        marker.project !== "nsbxedrbzdqikjowbusp" ||
        marker.port !== 55432 ||
        target.port !== "55432"
      )
        throw new Error("Browser fixture database ownership is unverified.");
    }
    // This isolated fixture worker is separate from the built Next server.
    Object.assign(process.env, { NODE_ENV: "test", TEST_STORAGE_MODE: "fake" });
    client = getTestDatabase();
  }
  return client;
}
export function browserTestConfiguration() {
  const artifact = JSON.parse(
    readFileSync(".local/test-auth.json", "utf8"),
  ) as { workspace: string; project: string; keys: Record<string, string> };
  if (
    artifact.workspace !== resolve(".") ||
    artifact.project !== "nsbxedrbzdqikjowbusp"
  )
    throw new Error("Unverified browser fixture secrets.");
  return parseAuthConfiguration({
    ...artifact.keys,
    BETTER_AUTH_URL: "https://127.0.0.1:3100",
  });
}
export async function createBrowserAdministrator() {
  const id = randomUUID();
  const email = `${id}@test.invalid`;
  const password = randomBytes(24).toString("base64url");
  const database = browserTestDatabase();
  const user = await database.user.create({
    data: {
      name: `Browser fixture ${id}`,
      email,
      role: "admin",
      status: "active",
    },
  });
  await database.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(password),
    },
  });
  return { id: user.id, email, password };
}
export function browserTotp(secret: string) {
  return new TOTP({
    secret: Secret.fromBase32(secret),
    digits: 6,
    period: 30,
  }).generate();
}
export async function passwordSignInThroughApi(
  page: Page,
  account: Awaited<ReturnType<typeof createBrowserAdministrator>>,
) {
  const response = await page.request.post("/api/auth/sign-in/email", {
    headers: { origin: "https://127.0.0.1:3100" },
    data: { email: account.email, password: account.password },
  });
  if (response.status() !== 200)
    throw new Error("Fixture password step failed.");
  return response;
}
export async function enrollThroughApi(page: Page) {
  const headers = { origin: "https://127.0.0.1:3100" };
  const start = await page.request.post("/api/admin-auth/enroll", {
    headers,
    data: {},
  });
  if (start.status() !== 200)
    throw new Error("Fixture enrollment step failed.");
  const pending = (await start.json()) as { secret?: string };
  if (!pending.secret) throw new Error("Fixture enrollment omitted its key.");
  const code = browserTotp(pending.secret);
  const confirmation = await page.request.post("/api/admin-auth/confirm", {
    headers,
    data: { code },
  });
  if (confirmation.status() !== 200)
    throw new Error("Fixture confirmation failed.");
  const verified = (await confirmation.json()) as { recoveryCodes?: string[] };
  if (!verified.recoveryCodes || verified.recoveryCodes.length !== 10)
    throw new Error("Fixture recovery codes missing.");
  return {
    secret: pending.secret,
    code,
    recoveryCodes: verified.recoveryCodes,
  };
}

export async function checkPublishedBrowsing(
  page: Page,
  data: {
    title: string;
    author: string;
    category: string;
    categorySlug: string;
    collectionName: string;
    collectionSlug: string;
    alt: string;
  },
) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/shop?q=" + encodeURIComponent(data.title));
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: data.title, exact: true }),
  });
  await expect(card).toBeVisible();
  await expect(card).toContainText(data.author);
  await page.goto("/sale?q=" + encodeURIComponent(data.title));
  await expect(
    page.getByRole("main").getByRole("heading", { name: "Sale", exact: true }),
  ).toBeVisible();
  await expect(card).toContainText("Sale options from");
  await expect(card).toContainText("20% off");
  await expect(card).toContainText("Tk 239.99 BDT");
  await page.goto("/shop?q=" + encodeURIComponent(data.title));
  await expect(card).toContainText("Tk 239.99 BDT");
  await expect
    .poll(() =>
      card
        .getByRole("img", { name: data.alt, exact: true })
        .evaluate(
          (image) =>
            image instanceof HTMLImageElement &&
            image.complete &&
            image.naturalWidth > 0,
        ),
    )
    .toBe(true);
  const openFilters = async () => {
    if ((page.viewportSize()?.width ?? 1280) < 1024)
      await page
        .getByRole("button", { name: "Filter and sort", exact: true })
        .click();
  };
  await openFilters();
  const filters =
    (page.viewportSize()?.width ?? 1280) >= 1024
      ? page.getByRole("complementary", { name: "Catalog filters" })
      : page.getByRole("dialog", { name: "Filter catalog", exact: true });
  await filters.getByLabel("In-stock options only", { exact: true }).check();
  await filters
    .getByLabel("Sort products", { exact: true })
    .selectOption("price-asc");
  await filters
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await expect(card).toBeVisible();
  await expect(page).toHaveURL(/inStock=1/);
  await openFilters();
  await filters
    .getByLabel("Minimum price (Tk)", { exact: true })
    .fill("300.00");
  await filters
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "No published products here yet",
      exact: true,
    }),
  ).toBeVisible();
  await openFilters();
  await filters
    .getByLabel("Minimum price (Tk)", { exact: true })
    .fill("200.00");
  await filters
    .getByLabel("Maximum price (Tk)", { exact: true })
    .fill("250.00");
  await filters
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await expect(card).toBeVisible();
  await page
    .getByRole("button", { name: "Search catalog", exact: true })
    .click();
  const search = page.getByRole("search", {
    name: "Search catalog",
    exact: true,
  });
  await search.getByRole("searchbox").fill(data.author);
  await search.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page
      .getByRole("main")
      .getByRole("heading", { name: "Search", exact: true }),
  ).toBeVisible();
  await expect(card).toBeVisible();
  await page.goto("/category");
  await page.getByRole("link", { name: data.category, exact: true }).click();
  await expect(page).toHaveURL(
    new RegExp("/category/" + data.categorySlug + "$"),
  );
  await expect(card).toBeVisible();
  await page.goto("/collections");
  await page
    .getByRole("link", { name: data.collectionName, exact: true })
    .click();
  await expect(page).toHaveURL(
    new RegExp("/collections/" + data.collectionSlug + "$"),
  );
  await expect(card).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  // Diagnostic artifacts only: Firefox/WebKit screenshot preparation injects an unnonced style.
  if (page.context().browser()?.browserType().name() === "chromium") {
    await page.screenshot({
      caret: "initial",
      path:
        ".local/visual/catalog-" +
        (page.viewportSize()?.width ?? 1280) +
        "-" +
        randomUUID() +
        ".png",
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 768, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
}
