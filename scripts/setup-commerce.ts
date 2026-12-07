import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import {
  parseDatabaseUrl,
  parseShoppingConfiguration,
} from "../src/server/config/env-schema";
import { getDatabase } from "../src/server/db/client";
import { commerceReadiness } from "../src/server/commerce/readiness";
const path = ".env.local";
let database: ReturnType<typeof getDatabase> | undefined;
try {
  if (
    process.argv.slice(2).join(" ") !== "--enable-local" ||
    !existsSync(path) ||
    lstatSync(path).isSymbolicLink()
  )
    throw new Error();
  const injected = { ...process.env };
  loadEnvFile(path);
  Object.assign(process.env, injected);
  if (
    process.env.APP_ENV !== "local" ||
    process.env.TEST_STORAGE_MODE === "fake" ||
    process.env.SHOPPING_ENABLED !== "true"
  )
    throw new Error();
  parseDatabaseUrl(process.env.DATABASE_URL);
  const configuration = parseShoppingConfiguration(process.env);
  if (new URL(configuration.BETTER_AUTH_URL).port !== "3000") throw new Error();
  database = getDatabase();
  const [identity] = await database.$queryRaw<
    { role: string; tables: bigint; secured: bigint }[]
  >`SELECT current_user AS role,count(*) AS tables,count(*) FILTER (WHERE rowsecurity) AS secured FROM pg_tables WHERE schemaname='goody_verse' AND tablename<>'_prisma_migrations'`;
  if (
    identity?.role !== "goody_verse_runtime" ||
    identity.tables !== 49n ||
    identity.secured !== 49n
  )
    throw new Error();
  const readiness = await commerceReadiness(database);
  const original = readFileSync(path, "utf8");
  if ((original.match(/^CHECKOUT_ENABLED=/gm) ?? []).length > 1)
    throw new Error();
  const updated = /^CHECKOUT_ENABLED=.*$/m.test(original)
    ? original.replace(/^CHECKOUT_ENABLED=.*$/m, "CHECKOUT_ENABLED=true")
    : original + "\nCHECKOUT_ENABLED=true\n";
  writeFileSync(path, updated, { mode: 0o600 });
  console.log(
    readiness.ready
      ? "Local checkout enabled; published prerequisites are ready."
      : "Local checkout switch enabled. Ordering remains unavailable until the owner publishes complete checkout rules, legal pages and COD delivery areas.",
  );
} catch {
  console.error(
    "Commerce activation stopped. Check the owned local setup and reviewed database without exposing credentials.",
  );
  process.exitCode = 1;
} finally {
  await database?.$disconnect().catch(() => undefined);
}
