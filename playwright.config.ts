import { defineConfig } from "@playwright/test";

const baseURL = "https://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  use: {
    baseURL,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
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
    timeout: 60_000,
    env: {
      APP_ENV: "local",
      TEST_STORAGE_MODE: "fake",
      APP_BUILD_TARGET: "check",
      BETTER_AUTH_URL: baseURL,
      NEXT_PUBLIC_BASE_URL: baseURL,
      PAYMENT_MODE: "sandbox",
      SMS_MODE: "sandbox",
      COURIER_MODE: "sandbox",
      CHECKOUT_ENABLED: "false",
    },
  },
});
