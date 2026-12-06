import { defineConfig } from "@playwright/test";
import baseline from "./playwright.config";
const baseURL = "https://127.0.0.1:3100";
export default defineConfig({
  ...baseline,
  testDir: "./tests/commerce-e2e",
  outputDir: ".local/commerce-e2e-results",
  fullyParallel: false,
  workers: 1,
  use: { ...baseline.use, trace: "off", screenshot: "off" },
  webServer: {
    command: "npm run preview:https",
    url: baseURL,
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      APP_ENV: "local",
      TEST_STORAGE_MODE: "fake",
      APP_BUILD_TARGET: "check",
      BETTER_AUTH_URL: baseURL,
      NEXT_PUBLIC_BASE_URL: baseURL,
      PAYMENT_MODE: "sandbox",
      SMS_MODE: "sandbox",
      COURIER_MODE: "sandbox",
      CHECKOUT_ENABLED: "true",
    },
  },
});
