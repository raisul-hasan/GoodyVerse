import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  use: { baseURL, reducedMotion: "reduce", trace: "retain-on-failure" },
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
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      APP_ENV: "local",
      PAYMENT_MODE: "sandbox",
      SMS_MODE: "sandbox",
      COURIER_MODE: "sandbox",
    },
  },
});
