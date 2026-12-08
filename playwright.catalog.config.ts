import { defineConfig } from "@playwright/test";
process.env.CATALOG_E2E_PROFILE = "true";
const baseURL = "https://127.0.0.1:3100";
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "catalog-launch.spec.ts",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  use: {
    baseURL,
    reducedMotion: "reduce",
    trace: "off",
    screenshot: "off",
    video: "off",
    ignoreHTTPSErrors: true,
  },
  projects: ["chromium", "firefox", "webkit"].flatMap((name) => [
    {
      name: `${name}-desktop`,
      use: {
        browserName: name as "chromium" | "firefox" | "webkit",
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: `${name}-mobile`,
      use: {
        browserName: name as "chromium" | "firefox" | "webkit",
        viewport: { width: 360, height: 800 },
      },
    },
  ]),
  webServer: {
    command: "npm run preview:https",
    url: baseURL,
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      APP_ENV: "local",
      TEST_STORAGE_MODE: "fake",
      APP_BUILD_TARGET: "catalog-check",
      LAUNCH_MODE: "catalog",
      NEXT_PUBLIC_UPLOAD_TRANSPORT: "signed",
      BETTER_AUTH_URL: baseURL,
      NEXT_PUBLIC_BASE_URL: baseURL,
      CUSTOMER_AUTH_ENABLED: "false",
      SHOPPING_ENABLED: "false",
      CHECKOUT_ENABLED: "false",
      AUTH_EMAIL_MODE: "disabled",
      PAYMENT_MODE: "sandbox",
      SMS_MODE: "sandbox",
      COURIER_MODE: "sandbox",
    },
  },
});
