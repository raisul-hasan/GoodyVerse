import type { NextConfig } from "next";
import { parseEnvironment } from "./src/server/config/env-schema";
import { validateHostedEnvironment } from "./src/config/catalog-release";
import { mkdirSync, writeFileSync } from "node:fs";

const environment = parseEnvironment(process.env);
if (environment.APP_ENV === "production")
  validateHostedEnvironment(process.env);
const buildTarget =
  environment.APP_BUILD_TARGET === "default"
    ? environment.NODE_ENV === "development"
      ? "preview"
      : "check"
    : environment.APP_BUILD_TARGET;
const typesConfig = `.local/tsconfig-${buildTarget}.json`;
const generatedTypes =
  buildTarget === "catalog" ? ".next/types" : `.next/${buildTarget}/types`;
mkdirSync(".local", { recursive: true, mode: 0o700 });
writeFileSync(
  typesConfig,
  JSON.stringify(
    {
      extends: "../tsconfig.json",
      compilerOptions: {
        tsBuildInfoFile: `./types-${buildTarget}.tsbuildinfo`,
      },
      include: [
        "../next-env.d.ts",
        "../*.ts",
        "../src/**/*.ts",
        "../src/**/*.tsx",
        "../scripts/**/*.ts",
        "../tests/**/*.ts",
        "../tests/**/*.tsx",
        "../netlify/**/*.ts",
        `../${generatedTypes}/**/*.ts`,
      ],
      exclude: ["../node_modules", "../.local", "../.netlify"],
    },
    null,
    2,
  ) + "\n",
  { mode: 0o600 },
);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  typescript: { tsconfigPath: typesConfig },
  // Local credentials, test images and recovery artifacts never belong in a server bundle.
  outputFileTracingExcludes: {
    "/*": [".local/**/*", ".env*", ".netlify/**/*", "tests/**/*"],
  },
  // Keep isolated generated caches under the existing ignored/linted-out .next root.
  distDir: buildTarget === "catalog" ? ".next" : `.next/${buildTarget}`,
};

export default nextConfig;
