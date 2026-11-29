import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

process.env.CHECKPOINT_DISABLE = "1";
process.env.PRISMA_HIDE_UPDATE_MESSAGE = "1";

const suppliedUrl = process.env.DIRECT_URL;
if (existsSync(".env.local")) loadEnvFile(".env.local");
if (process.env.APP_ENV && process.env.APP_ENV !== "local") {
  throw new Error("This task permits development/test migrations only.");
}
const raw = suppliedUrl ?? process.env.DIRECT_URL;
let url: URL | undefined;
let shadowDatabaseUrl: string | undefined;
if (raw?.trim()) {
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid DIRECT_URL configuration.");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const approvedCloud =
    url.hostname === "aws-0-ap-southeast-1.pooler.supabase.com" &&
    decodeURIComponent(url.username) === "postgres.nsbxedrbzdqikjowbusp" &&
    url.port === "5432" &&
    url.pathname === "/postgres";
  const approvedTest =
    local &&
    ["/goody_verse_test", "/goody_verse_shadow"].includes(url.pathname);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hash ||
    (!approvedCloud && !approvedTest)
  ) {
    throw new Error("Refusing an unapproved database migration target.");
  }
  url.searchParams.set("schema", "goody_verse");
  for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert"])
    url.searchParams.delete(key);
  if (approvedCloud) {
    if (process.argv.includes("dev") && process.argv.includes("migrate")) {
      throw new Error(
        "Migration generation must use the dedicated local test target.",
      );
    }
    const ca = resolve(".local/tls/supabase-ca.crt");
    if (!existsSync(ca))
      throw new Error("The approved provider CA certificate is required.");
    url.searchParams.set("sslmode", "verify-full");
    url.searchParams.set("sslrootcert", ca);
  } else if (url.pathname === "/goody_verse_test") {
    const shadow = new URL(url);
    shadow.pathname = "/goody_verse_shadow";
    shadowDatabaseUrl = shadow.toString();
  } else if (process.argv.includes("dev") && process.argv.includes("migrate")) {
    throw new Error(
      "Generate migrations only from the dedicated test database.",
    );
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(url
    ? {
        datasource: {
          url: url.toString(),
          ...(shadowDatabaseUrl ? { shadowDatabaseUrl } : {}),
        },
      }
    : {}),
});
