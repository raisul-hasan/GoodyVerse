import type { NextConfig } from "next";
import { parseEnvironment } from "./src/server/config/env-schema";

const environment = parseEnvironment(process.env);
const buildTarget =
  environment.APP_BUILD_TARGET === "default"
    ? environment.NODE_ENV === "development"
      ? "preview"
      : "check"
    : environment.APP_BUILD_TARGET;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  // Keep isolated generated caches under the existing ignored/linted-out .next root.
  distDir: `.next/${buildTarget}`,
};

export default nextConfig;
