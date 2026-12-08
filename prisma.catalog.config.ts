import { defineConfig } from "prisma/config";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
const injected = { ...process.env };
if (existsSync(".env.local")) loadEnvFile(".env.local");
Object.assign(process.env, injected);
process.env.CHECKPOINT_DISABLE = "1";
process.env.PRISMA_HIDE_UPDATE_MESSAGE = "1";
let datasource: { url: string; shadowDatabaseUrl?: string } | undefined;
if (process.env.DIRECT_URL) {
  const url = new URL(process.env.DIRECT_URL);
  if (
    process.env.APP_ENV !== "local" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "55433" ||
    !["/goody_verse_catalog_test", "/goody_verse_catalog_shadow"].includes(
      url.pathname,
    ) ||
    decodeURIComponent(url.username) !== "goody_verse_test_setup" ||
    !url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      "This configuration permits only the owned catalog test database.",
    );
  url.searchParams.set("schema", "goody_verse");
  const shadow = new URL(url);
  shadow.pathname = "/goody_verse_catalog_shadow";
  datasource = {
    url: url.toString(),
    ...(url.pathname.endsWith("_test")
      ? { shadowDatabaseUrl: shadow.toString() }
      : {}),
  };
}
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(datasource ? { datasource } : {}),
});
