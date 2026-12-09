import { defineConfig } from "@playwright/test";
import baseConfig from "./playwright.config";

const baseURL = "http://127.0.0.1:3200";
export default defineConfig({
  ...baseConfig,
  testDir: "./tests/components",
  use: { ...baseConfig.use, baseURL },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3200",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      APP_ENV: "local",
      APP_BUILD_TARGET: "components",
      TEST_STORAGE_MODE: "fake",
      NEXT_PUBLIC_BASE_URL: baseURL,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
