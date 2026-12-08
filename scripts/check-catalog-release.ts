import { createHash, X509Certificate } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import {
  catalogTarget,
  parseHostedDatabaseUrl,
  validateHostedEnvironment,
} from "../src/config/catalog-release";
import {
  parseAuthConfiguration,
  parseEnvironment,
} from "../src/server/config/env-schema";

export function checkMigrationFiles() {
  const expected = catalogTarget.migrationHashes;
  const names = readdirSync("prisma/migrations")
    .filter((n) => /^\d{14}_/.test(n))
    .sort();
  if (JSON.stringify(names) !== JSON.stringify(Object.keys(expected).sort()))
    throw new Error("Migration inventory does not match the reviewed release.");
  for (const name of names) {
    // Git's Windows checkout conversion must not change the reviewed SQL identity.
    const sql = readFileSync(
      resolve("prisma/migrations", name, "migration.sql"),
      "utf8",
    ).replace(/\r\n/g, "\n");
    if (
      createHash("sha256").update(sql).digest("hex") !==
      expected[name as keyof typeof expected]
    )
      throw new Error("A reviewed migration was changed.");
  }
  return names;
}
export function checkCatalogRelease(
  input: Readonly<Record<string, string | undefined>> = process.env,
  targetInput: unknown = catalogTarget,
) {
  const target = validateHostedEnvironment(input, targetInput);
  checkMigrationFiles();
  parseHostedDatabaseUrl(input.DATABASE_URL, target);
  parseAuthConfiguration(input, targetInput);
  const names = [
    "BETTER_AUTH_SECRET",
    "ADMIN_2FA_ENCRYPTION_KEY",
    "RECOVERY_CODE_PEPPER",
    "RATE_LIMIT_PEPPER",
    "HOST_REQUEST_GUARD_KEY",
    "CRON_SECRET",
  ];
  const keys = names.map((name) => input[name] ?? "");
  if (
    keys.some(
      (value) =>
        !/^[A-Za-z0-9+/]{43}=$/.test(value) ||
        Buffer.from(value, "base64").length !== 32 ||
        Buffer.from(value, "base64").toString("base64") !== value,
    ) ||
    new Set(keys).size !== keys.length
  )
    throw new Error("Configure six independent private 32-byte security keys.");
  const ca = new X509Certificate(
    Buffer.from(input.DATABASE_CA_CERT_BASE64 ?? "", "base64"),
  );
  if (
    !ca.ca ||
    Date.parse(ca.validTo) <= Date.now() ||
    Date.parse(ca.validFrom) > Date.now()
  )
    throw new Error("A current trusted database CA is required.");
  if (
    !input.SUPABASE_SECRET_KEY?.startsWith("sb_secret_") ||
    (input.MEDIA_QUARANTINE_CLEANUP_ENABLED !== "false" &&
      input.MEDIA_QUARANTINE_CLEANUP_ENABLED !== "true")
  )
    throw new Error("Complete private storage and cleanup configuration.");
  return target;
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  if (process.argv.slice(2).join(" ") === "--types") {
    const environment = parseEnvironment(process.env),
      target =
        environment.APP_BUILD_TARGET === "default"
          ? environment.NODE_ENV === "development"
            ? "preview"
            : "check"
          : environment.APP_BUILD_TARGET;
    for (const args of [
      ["node_modules/next/dist/bin/next", "typegen"],
      [
        "node_modules/typescript/bin/tsc",
        "--noEmit",
        "--project",
        `.local/tsconfig-${target}.json`,
      ],
    ]) {
      const child = spawnSync(process.execPath, args, {
        stdio: "inherit",
        windowsHide: true,
      });
      if (child.status !== 0) {
        process.exitCode = 1;
        break;
      }
    }
  } else {
    try {
      checkCatalogRelease();
      console.log(
        "Catalog production configuration and seven canonical migration hashes verified. No network or database change performed.",
      );
    } catch {
      console.error(
        "Catalog preflight failed. Complete the verified target and private configuration using docs/CATALOG_DEPLOYMENT.md; values are never printed.",
      );
      process.exitCode = 1;
    }
  }
}
