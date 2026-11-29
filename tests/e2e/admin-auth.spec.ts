import { expect, test } from "@playwright/test";
import {
  createBrowserAdministrator,
  browserTestDatabase,
  browserTotp,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestConfiguration,
} from "../helpers/accounts";
import { keyedDigest } from "../../src/server/security/crypto";

test("administrator enrolls, saves recovery codes, reaches admin and signs out", async ({
  page,
  browserName,
}) => {
  const account = await createBrowserAdministrator();
  const errors: string[] = [];
  const safeMessage = (value: string) =>
    value
      .replace(/data:image\/[a-z]+;base64,[a-zA-Z0-9+/=]+/g, "[private image]")
      .replace(/[a-zA-Z0-9+/_=-]{32,}/g, "[opaque value]");
  page.on("pageerror", (error) => errors.push(safeMessage(error.message)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(safeMessage(message.text()));
  });
  await page.goto("/sign-in/admin");
  await page.getByLabel("Email address", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  const signInReply = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/auth/sign-in/email" &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const sessionHeader =
    (await (await signInReply).headerValues("set-cookie")).find((value) =>
      value.startsWith("__Secure-goody-verse.session_token="),
    ) ?? "";
  for (const flag of [
    /(?:^|;)\s*Secure(?:;|$)/i,
    /(?:^|;)\s*HttpOnly(?:;|$)/i,
    /(?:^|;)\s*SameSite=Lax(?:;|$)/i,
    /(?:^|;)\s*Path=\/(?:;|$)/i,
  ])
    expect(
      flag.test(sessionHeader),
      "Required private session cookie attribute",
    ).toBe(true);
  expect(
    /(?:^|;)\s*Domain=/i.test(sessionHeader),
    "Session must be host-only",
  ).toBe(false);
  await expect(page).toHaveURL(/\/sign-in\/admin\/enroll$/);
  const browserCookie = (await page.context().cookies()).find((value) =>
    value.name.endsWith("goody-verse.session_token"),
  );
  expect(
    !!browserCookie?.httpOnly &&
      !!browserCookie?.secure &&
      browserCookie?.domain === "127.0.0.1" &&
      browserCookie?.path === "/",
    JSON.stringify({
      exists: !!browserCookie,
      httpOnly: browserCookie?.httpOnly,
      secure: browserCookie?.secure,
      sameSite: browserCookie?.sameSite,
    }),
  ).toBe(true);
  if (process.platform === "win32" && browserName === "webkit") {
    test.info().annotations.push({
      type: "coverage-limitation",
      description:
        "Owner-approved Amendment 4: Windows WebKit reports None for explicit SameSite=Lax in an independent HTTPS control. Wire attributes and all remaining auth checks stay required; native SameSite enforcement is not verified here.",
    });
  } else {
    expect(browserCookie?.sameSite === "Lax", "Native SameSite=Lax").toBe(true);
  }
  expect(
    [303, 307].includes(
      (await page.request.get("/admin", { maxRedirects: 0 })).status(),
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Set up authenticator", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: "Authenticator setup QR code" }),
  ).toBeVisible();
  await page.getByText("Enter a setup key instead", { exact: true }).click();
  const secret = await page.locator(".security-key").textContent();
  if (!secret) throw new Error("The fixture setup key is missing.");
  await page
    .getByLabel("Authenticator code", { exact: true })
    .fill(browserTotp(secret));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Save your recovery codes" }),
  ).toBeVisible();
  await expect(page.locator(".recovery-codes li")).toHaveCount(10);
  await page.getByLabel("I saved these recovery codes").check();
  await page
    .getByRole("button", { name: "Continue to admin", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Shop administration" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Activity", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Recent activity" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in\/admin$/);
  const denied = await page.request.get("/admin", { maxRedirects: 0 });
  expect([303, 307].includes(denied.status())).toBe(true);
  expect(errors).toEqual([]);
});

test("native cross-origin logout is rejected without changing session or assurance", async ({
  page,
}) => {
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const database = browserTestDatabase();
  const before = await database.session.findFirstOrThrow({
    where: { userId: account.id },
    select: { id: true, expiresAt: true, assurance: true },
  });
  await page.route("https://localhost:3100/csrf-control", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><html lang="en"><title>Local cross-origin control</title><form method="post" action="https://127.0.0.1:3100/api/admin-auth/logout"><button type="submit">Attempt cross-origin logout</button></form></html>',
    }),
  );
  await page.goto("https://localhost:3100/csrf-control");
  const rejectedReply = page.waitForResponse(
    (response) =>
      response.url() === "https://127.0.0.1:3100/api/admin-auth/logout" &&
      response.request().method() === "POST",
  );
  await page
    .getByRole("button", { name: "Attempt cross-origin logout" })
    .click();
  const rejected = await rejectedReply;
  expect(rejected.status()).toBe(403);
  expect(
    (await rejected.request().allHeaders()).origin === "https://localhost:3100",
  ).toBe(true);
  const after = await database.session.findUniqueOrThrow({
    where: { id: before.id },
    select: { id: true, expiresAt: true, assurance: true },
  });
  expect(after.expiresAt.getTime() === before.expiresAt.getTime()).toBe(true);
  expect(
    JSON.stringify(after.assurance) === JSON.stringify(before.assurance),
  ).toBe(true);
  expect((await page.request.get("/admin", { maxRedirects: 0 })).status()).toBe(
    200,
  );
});

test("private auth replies omit tokens and fresh server guards deny changed roles and expiry", async ({
  page,
}) => {
  const account = await createBrowserAdministrator();
  const response = await passwordSignInThroughApi(page, account);
  expect(Object.keys(await response.json()).sort()).toEqual(["next", "ok"]);
  const cookie = (await page.context().cookies()).find((value) =>
    value.name.endsWith("goody-verse.session_token"),
  );
  expect(
    !!cookie?.httpOnly && !!cookie?.secure,
    JSON.stringify({
      exists: !!cookie,
      httpOnly: cookie?.httpOnly,
      secure: cookie?.secure,
      sameSite: cookie?.sameSite,
    }),
  ).toBe(true);
  const setCookie =
    response
      .headersArray()
      .filter((value) => value.name.toLowerCase() === "set-cookie")
      .map((value) => value.value)
      .find((value) =>
        value.startsWith("__Secure-goody-verse.session_token="),
      ) ?? "";
  expect(/(?:^|;)\s*SameSite=Lax(?:;|$)/i.test(setCookie)).toBe(true);
  const enrollment = await enrollThroughApi(page);
  expect((await page.request.get("/admin", { maxRedirects: 0 })).status()).toBe(
    200,
  );
  const headers = { origin: "https://127.0.0.1:3100" };
  expect(
    (
      await page.request.post("/api/admin-auth/verify", {
        headers,
        data: { code: enrollment.code },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/admin-auth/recover", {
        headers,
        data: { code: enrollment.recoveryCodes[0] },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await page.request.post("/api/admin-auth/recover", {
        headers,
        data: { code: enrollment.recoveryCodes[0] },
      })
    ).status(),
  ).toBe(400);
  const database = browserTestDatabase();
  for (const role of ["staff", "customer"] as const) {
    await database.user.update({ where: { id: account.id }, data: { role } });
    expect(
      [303, 307].includes(
        (await page.request.get("/admin", { maxRedirects: 0 })).status(),
      ),
    ).toBe(true);
  }
  await database.user.update({
    where: { id: account.id },
    data: { role: "admin", status: "blocked" },
  });
  expect(
    [303, 307].includes(
      (await page.request.get("/admin/audit", { maxRedirects: 0 })).status(),
    ),
  ).toBe(true);
  await database.user.update({
    where: { id: account.id },
    data: { status: "active", securityVersion: { increment: 1 } },
  });
  const stale = await page.request.get("/admin", { maxRedirects: 0 });
  expect(stale.headers().location?.endsWith("/sign-in/admin/two-factor")).toBe(
    true,
  );
  await database.session.updateMany({
    where: { userId: account.id },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  expect(
    (await page.request.get("/admin", { maxRedirects: 0 }))
      .headers()
      .location?.endsWith("/sign-in/admin"),
  ).toBe(true);
});

test("auth endpoints enforce origins, body bounds, signup denial and unspoofable client addressing", async ({
  page,
}) => {
  const account = await createBrowserAdministrator();
  expect(
    (
      await page.request.post("/api/auth/sign-in/email", {
        headers: { origin: "https://untrusted.invalid" },
        data: { email: account.email, password: account.password },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await page.request.post("/api/auth/sign-in/email", {
        data: { email: account.email, password: account.password },
      })
    ).status(),
  ).toBe(403);
  const headers = { origin: "https://127.0.0.1:3100" };
  expect(
    (
      await page.request.post("/api/auth/sign-up/email", {
        headers,
        data: { role: "admin" },
      })
    ).status(),
  ).toBe(404);
  expect((await page.request.get("/api/auth/get-session")).status()).toBe(404);
  expect(
    (
      await page.request.post("/api/auth/sign-in/email", {
        headers,
        data: {
          email: account.email,
          password: account.password,
          role: "admin",
        },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/auth/sign-in/email", {
        headers,
        data: { oversized: "x".repeat(5000) },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/admin-auth/verify", {
        headers,
        data: { code: "123456" },
      })
    ).status(),
  ).toBe(401);
  const spoofed = "203.0.113.17";
  expect(
    (
      await page.request.post("/api/auth/sign-in/email", {
        headers: {
          ...headers,
          "x-forwarded-for": spoofed,
          "x-goody-verse-client-ip": spoofed,
          "x-goody-verse-client-proof": "fake",
        },
        data: { email: account.email, password: account.password },
      })
    ).status(),
  ).toBe(200);
  const pepper = Buffer.from(
    browserTestConfiguration().RATE_LIMIT_PEPPER,
    "base64",
  );
  const key = `login-ip:${keyedDigest(`rate:v1:login-ip:${spoofed}`, pepper)}`;
  expect(
    (await browserTestDatabase().rateLimit.findUnique({ where: { key } })) ===
      null,
  ).toBe(true);
});

test("production responses use fresh nonces, bounded policies and private auth caching", async ({
  page,
}) => {
  const first = await page.request.get("/sign-in/admin");
  const second = await page.request.get("/sign-in/admin");
  const policy = first.headers()["content-security-policy"] ?? "";
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  const nextNonce = /'nonce-([^']+)'/.exec(
    second.headers()["content-security-policy"] ?? "",
  )?.[1];
  expect(!!nonce && !!nextNonce && nonce !== nextNonce).toBe(true);
  expect(policy.includes("'unsafe-eval'")).toBe(false);
  expect(policy.includes("frame-ancestors 'none'")).toBe(true);
  expect(first.headers()["cache-control"].includes("no-store")).toBe(true);
  expect(first.headers()["x-content-type-options"]).toBe("nosniff");
  await page.goto("/sign-in/admin");
  expect((await page.locator("script[nonce]").count()) > 0).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
