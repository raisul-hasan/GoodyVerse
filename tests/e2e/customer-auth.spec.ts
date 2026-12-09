import { expect, test, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import {
  customerMailLink,
  customerBrowserConfiguration,
} from "../helpers/customer-mail";
import { readPreviewMessages } from "../../src/server/email/preview-provider";
import { customerCookieName } from "../../src/server/customer-auth/policy";

// Proof links/password requests must never enter diagnostic trace artifacts.
// Every functional/security assertion remains enabled in every browser project.
test.use({ trace: "off" });
test.afterEach(async ({ page }, info) => {
  // Prevent the runner's failure DOM context from retaining private input/proof state.
  if (info.status !== info.expectedStatus)
    await page.goto("about:blank").catch(() => undefined);
});
const origin = "https://127.0.0.1:3100";
function customer() {
  return {
    name: "Customer fixture " + randomUUID(),
    email: randomUUID() + "@test.invalid",
    password: randomBytes(24).toString("base64url"),
  };
}
async function post(
  page: Page,
  action: string,
  data: unknown = {},
  source = origin,
) {
  return page.request.post(`/api/customer-auth/${action}`, {
    headers: { origin: source },
    data,
  });
}
async function signInForm(
  page: Page,
  input: { email: string; password: string },
) {
  const form = page.getByRole("form", {
    name: "Customer sign in",
    exact: true,
  });
  await form.getByLabel("Email address", { exact: true }).fill(input.email);
  await form.getByLabel("Password", { exact: true }).fill(input.password);
  await form.getByRole("button", { name: "Sign in", exact: true }).click();
}
async function openEmailLink(page: Page, link: string) {
  // Native email navigation without recording the proof URL in a goto call log.
  await page.evaluate((destination) => {
    window.location.href = destination;
  }, link);
}
test("customer registers, verifies, signs in, resets password and signs out through forms", async ({
  page,
  browserName,
}) => {
  test.setTimeout(90_000);
  const input = customer();
  const errors: string[] = [];
  // Passive observer: fixed categories only. No raw errors, URLs, tokens or payloads.
  const routeCodes: Readonly<Record<string, string>> = {
    "/": "home",
    "/account": "account",
    "/sign-in": "sign-in",
    "/sign-in/verify-email": "verify-email-page",
    "/sign-in/reset-password": "reset-password-page",
    "/api/customer-auth/register": "register-api",
    "/api/customer-auth/verify-email": "verify-email-api",
    "/api/customer-auth/sign-in": "sign-in-api",
    "/api/customer-auth/sign-out": "sign-out-api",
    "/api/customer-auth/request-password-reset": "request-reset-api",
    "/api/customer-auth/reset-password": "reset-password-api",
    "/api/customer-auth/session": "customer-session-api",
  };
  function classify(raw: string) {
    try {
      const value = new URL(raw, origin);
      return {
        sameOrigin: value.origin === origin,
        route:
          routeCodes[value.pathname] ??
          (value.pathname.startsWith("/_next/")
            ? "next-asset"
            : value.pathname.startsWith("/api/shopping/")
              ? "shopping-api"
              : value.pathname.startsWith("/api/customer-auth/")
                ? "other-customer-api"
                : "other"),
      };
    } catch {
      return { sameOrigin: false, route: "unparseable" };
    }
  }
  page.on("pageerror", (failure) => {
    const addresses = (
      failure.message.match(/https?:\/\/[^\s"'<>]+/g) ?? []
    ).slice(0, 5);
    console.log(
      JSON.stringify({
        observer: "pageerror",
        stage: classify(page.url()).route,
        category: /access control/i.test(failure.message)
          ? "access-control"
          : "runtime",
        fetchBlocked: /Fetch API cannot load/i.test(failure.message),
        addresses: addresses.map(classify),
      }),
    );
  });
  page.on("requestfailed", (request) => {
    const reason = request.failure()?.errorText ?? "";
    console.log(
      JSON.stringify({
        observer: "requestfailed",
        stage: classify(page.url()).route,
        ...classify(request.url()),
        navigation: request.isNavigationRequest(),
        category: /cancel|abort/i.test(reason)
          ? "cancelled"
          : /access control/i.test(reason)
            ? "access-control"
            : /certificate|tls|ssl/i.test(reason)
              ? "tls"
              : "network",
      }),
    );
  });
  page.on("response", (response) => {
    if (response.status() < 300) return;
    console.log(
      JSON.stringify({
        observer: "response",
        stage: classify(page.url()).route,
        ...classify(response.url()),
        status: response.status(),
      }),
    );
  });

  page.on("pageerror", (failure) => {
    // Useful categories only: never retain credentials, proof URLs or error payloads.
    const kind = /access control/i.test(failure.message)
      ? "access control"
      : "runtime";
    const route = failure.message.includes("/api/shopping/state")
      ? "shopping read"
      : "other route";
    errors.push(`Unexpected browser error (${kind}; ${route}).`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const expectedCredentialRejection =
      message.location().url === origin + "/api/customer-auth/sign-in" &&
      /Failed to load resource.*\b401\b/.test(message.text());
    if (!expectedCredentialRejection)
      errors.push("Unexpected browser console error.");
  });
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in$/);
  const registration = page.getByRole("form", {
    name: "Create account",
    exact: true,
  });
  await registration.getByLabel("Full name", { exact: true }).fill(input.name);
  await registration
    .getByLabel("Email address", { exact: true })
    .fill(input.email);
  await registration
    .getByLabel("Password", { exact: true })
    .fill(input.password);
  await registration
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(registration.getByRole("status")).toContainText(
    "If this address is eligible",
  );
  await signInForm(page, input);
  await expect(
    page
      .getByRole("form", { name: "Customer sign in", exact: true })
      .getByRole("alert"),
  ).toContainText("Verify your email");
  const verificationLink = await customerMailLink(input.email, "verify");
  await openEmailLink(page, verificationLink);
  await expect(
    page.getByRole("heading", { name: "Verify your email", exact: true }),
  ).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash === "")).toBe(true);
  await page
    .getByRole("button", { name: "Verify my email", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Email verified");
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === customerCookieName,
    ),
  ).toBe(false);
  await page
    .getByRole("link", { name: "Continue to sign in", exact: true })
    .click();
  const loginReply = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/customer-auth/sign-in" &&
      response.request().method() === "POST",
  );
  await signInForm(page, input);
  const wire =
    (await (await loginReply).headerValues("set-cookie")).find((value) =>
      value.startsWith(customerCookieName + "="),
    ) ?? "";
  expect(
    /;\s*HttpOnly/i.test(wire) &&
      /;\s*Secure/i.test(wire) &&
      /;\s*SameSite=Lax/i.test(wire) &&
      !/;\s*Domain=/i.test(wire),
  ).toBe(true);
  await expect(page).toHaveURL(/\/account$/);
  await expect(
    page.getByRole("heading", { name: "Hello, " + input.name, exact: true }),
  ).toBeVisible();
  const cookie = (await page.context().cookies()).find(
    (entry) => entry.name === customerCookieName,
  );
  expect(
    Boolean(
      cookie?.secure &&
      cookie.httpOnly &&
      cookie.domain === "127.0.0.1" &&
      cookie.path === "/",
    ),
  ).toBe(true);
  if (process.platform === "win32" && browserName === "webkit")
    test.info().annotations.push({
      type: "coverage-limitation",
      description:
        "Existing owner-approved Windows WebKit SameSite inspection limitation: wire Lax and all origin/session assertions remain required; native enforcement is not claimed.",
    });
  else expect(cookie?.sameSite === "Lax").toBe(true);
  expect(
    (await post(page, "sign-out", {}, "https://untrusted.invalid")).status(),
  ).toBe(403);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Hello, " + input.name, exact: true }),
  ).toBeVisible();
  const stale = await page
    .context()
    .browser()!
    .newContext({ baseURL: origin, ignoreHTTPSErrors: true });
  await stale.addCookies(
    (await page.context().cookies()).filter((entry) =>
      entry.name.startsWith("__Secure-goody-verse-customer."),
    ),
  );
  try {
    await page.goto("/sign-in/forgot-password");
    await page.getByLabel("Email address", { exact: true }).fill(input.email);
    await page
      .getByRole("button", { name: "Send reset link", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "If this address is eligible",
    );
    await openEmailLink(page, await customerMailLink(input.email, "reset"));
    await expect(
      page.getByRole("heading", { name: "Set a new password", exact: true }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => location.hash === ""))
      .toBe(true);
    const password = randomBytes(24).toString("base64url");
    await page.getByLabel("New password", { exact: true }).fill(password);
    await page
      .getByRole("button", { name: "Update password", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Password updated");
    const old = await stale.request.get("/account", { maxRedirects: 0 });
    expect([303, 307].includes(old.status())).toBe(true);
    await page
      .getByRole("link", { name: "Continue to sign in", exact: true })
      .click();
    await signInForm(page, input);
    await expect(
      page
        .getByRole("form", { name: "Customer sign in", exact: true })
        .getByRole("alert"),
    ).toBeVisible();
    await signInForm(page, { email: input.email, password });
    await expect(page).toHaveURL(/\/account$/);
    await page
      .getByRole("main")
      .getByRole("button", { name: "Sign out", exact: true })
      .click();
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(
      [303, 307].includes(
        (await page.request.get("/account", { maxRedirects: 0 })).status(),
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await stale.close();
  }
});

test("customer and administrator sessions coexist without recovery or inbox privilege crossing", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const input = customer();
  expect((await post(page, "register", input)).status()).toBe(200);
  const link = await customerMailLink(input.email, "verify");
  expect(
    (
      await post(page, "verify-email", { token: new URL(link).hash.slice(1) })
    ).status(),
  ).toBe(200);
  expect(
    (
      await post(page, "sign-in", {
        email: input.email,
        password: input.password,
      })
    ).status(),
  ).toBe(200);
  const onlyCustomer = await browser.newContext({
    baseURL: origin,
    ignoreHTTPSErrors: true,
  });
  await onlyCustomer.addCookies(
    (await page.context().cookies()).filter((entry) =>
      entry.name.startsWith("__Secure-goody-verse-customer."),
    ),
  );
  try {
    const denied = await onlyCustomer.request.get("/admin/dev/auth-mail", {
      maxRedirects: 0,
    });
    expect(
      [303, 307].includes(denied.status()) &&
        denied.headers().location?.endsWith("/sign-in/admin"),
    ).toBe(true);
    const administrator = await createBrowserAdministrator();
    await passwordSignInThroughApi(page, administrator);
    const passwordOnly = await page.request.get("/admin/dev/auth-mail", {
      maxRedirects: 0,
    });
    expect(
      passwordOnly.headers().location?.endsWith("/sign-in/admin/enroll"),
    ).toBe(true);
    await enrollThroughApi(page);
    const inbox = await page.request.get("/admin/dev/auth-mail");
    expect(inbox.status()).toBe(200);
    expect((await inbox.text()).includes("Local email preview")).toBe(true);
    const before = await browserTestDatabase().account.findFirstOrThrow({
      where: { userId: administrator.id, providerId: "credential" },
    });
    expect(
      (
        await post(page, "request-reset", { email: administrator.email })
      ).status(),
    ).toBe(200);
    expect(
      (await readPreviewMessages(customerBrowserConfiguration())).some(
        (message) => message.to === administrator.email,
      ),
    ).toBe(false);
    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: "Hello, " + input.name, exact: true }),
    ).toBeVisible();
    expect((await post(page, "sign-out")).status()).toBe(200);
    expect((await page.request.get("/admin/dev/auth-mail")).status()).toBe(200);
    const after = await browserTestDatabase().account.findUniqueOrThrow({
      where: { id: before.id },
    });
    expect(after.password === before.password).toBe(true);
    expect(
      (await page.context().cookies()).some(
        (entry) => entry.name === "__Secure-goody-verse.session_token",
      ),
    ).toBe(true);
    await browserTestDatabase().adminSessionAssurance.updateMany({
      where: { userId: administrator.id },
      data: {
        verifiedAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
    expect(
      (await page.request.get("/admin/dev/auth-mail", { maxRedirects: 0 }))
        .headers()
        .location?.endsWith("/sign-in/admin/two-factor"),
    ).toBe(true);
  } finally {
    await onlyCustomer.close();
  }
});

test("customer routes are private, deny forged requests and fit both presets at three widths", async ({
  page,
  browserName,
}) => {
  const input = customer();
  expect(
    (await post(page, "register", { ...input, role: "admin" })).status(),
  ).toBe(400);
  expect(
    (await post(page, "register", input, "https://untrusted.invalid")).status(),
  ).toBe(403);
  expect((await post(page, "sign-up/email", input)).status()).toBe(404);
  for (const path of [
    "/sign-in",
    "/sign-in/forgot-password",
    "/sign-in/reset-password",
    "/sign-in/verify-email",
  ]) {
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"].includes("no-store")).toBe(true);
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  }
  await page.goto("/sign-in");
  const registration = page.getByRole("form", {
    name: "Create account",
    exact: true,
  });
  await registration.getByLabel("Full name", { exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(
    registration.getByLabel("Email address", { exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    registration.getByLabel("Password", { exact: true }),
  ).toBeFocused();
  await expect(
    registration.getByLabel("Password", { exact: true }),
  ).toHaveAccessibleDescription("Use 12–128 characters.");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(
    registration.getByLabel("Password", { exact: true }),
  ).toHaveAttribute("type", "text");
  await page.keyboard.press("Enter");
  await expect(
    registration.getByLabel("Password", { exact: true }),
  ).toHaveAttribute("type", "password");
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ["charcoal", "paper-pine"]) {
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
      const columns = await page
        .locator(".customer-auth-grid")
        .evaluate(
          (element) =>
            getComputedStyle(element).gridTemplateColumns.split(" ").length,
        );
      expect(columns).toBe(width >= 768 ? 2 : 1);
      if (browserName === "chromium") {
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        await page.screenshot({
          caret: "initial",
          path: `.local/visual/customer-auth-${theme}-${width}-${randomUUID()}.png`,
          fullPage: true,
        });
      }
    }
  }
});
