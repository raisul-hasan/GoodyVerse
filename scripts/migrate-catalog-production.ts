import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { operatorConnection } from "./setup-catalog-production";
import { checkMigrationFiles } from "./check-catalog-release";
import { pathToFileURL } from "node:url";
import type pg from "pg";
import { catalogTarget } from "../src/config/catalog-release";
export async function verifyCatalogDatabase(client: pg.Client) {
  const inventory = await client.query(
    "SELECT count(*)::integer AS n,count(*) FILTER (WHERE rowsecurity)::integer AS secured FROM pg_tables WHERE schemaname='goody_verse' AND tablename<>'_prisma_migrations'",
  );
  if (inventory.rows[0].n !== 50 || inventory.rows[0].secured !== 50)
    throw new Error("Unexpected private table inventory.");
  const role = await client.query(
    "SELECT (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication OR EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)) AS unsafe,rolcanlogin AS login,has_schema_privilege(rolname,'goody_verse','CREATE') AS schema_create,has_table_privilege(rolname,'goody_verse.audit_logs','UPDATE') AS audit_update,has_table_privilege(rolname,'goody_verse.audit_logs','DELETE') AS audit_delete,has_table_privilege(rolname,'goody_verse.publication_snapshots','UPDATE') AS history_update,has_table_privilege(rolname,'goody_verse.inventory_movements','UPDATE') AS stock_update,has_table_privilege(rolname,'goody_verse.media_upload_intents','DELETE') AS intent_delete FROM pg_roles r WHERE rolname='goody_verse_runtime'",
  );
  const data = role.rows[0];
  if (
    !data ||
    data.login !== true ||
    Object.entries(data).some(
      ([key, value]) => key !== "login" && value !== false,
    )
  )
    throw new Error("Unexpected runtime privileges.");
  const browser = await client.query(
    "SELECT count(*)::integer AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE n.nspname='goody_verse' AND (a.grantee=0 OR a.grantee IN (SELECT oid FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')))",
  );
  if (browser.rows[0].n !== 0)
    throw new Error("Unexpected browser/Data API grants.");
  const history = await client.query(
    "SELECT migration_name,checksum FROM goody_verse._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name",
  );
  if (
    JSON.stringify(
      Object.fromEntries(
        history.rows.map((row) => [row.migration_name, row.checksum]),
      ),
    ) !== JSON.stringify(catalogTarget.migrationHashes)
  )
    throw new Error("Migration identities do not match the canonical release.");
}
export function createMigrationBundle() {
  const names = checkMigrationFiles(),
    directory = resolve(".local/catalog-operator", randomUUID());
  const migrations = resolve(directory, "migrations"),
    configPath = resolve(directory, "prisma.config.ts");
  mkdirSync(migrations, { recursive: true, mode: 0o700 });
  for (const name of names) {
    const folder = resolve(migrations, name);
    mkdirSync(folder, { mode: 0o700 });
    writeFileSync(
      resolve(folder, "migration.sql"),
      readFileSync(
        resolve("prisma/migrations", name, "migration.sql"),
        "utf8",
      ).replace(/\r\n/g, "\n"),
      { flag: "wx", mode: 0o600 },
    );
  }
  writeFileSync(
    resolve(migrations, "migration_lock.toml"),
    'provider = "postgresql"\n',
    { flag: "wx", mode: 0o600 },
  );
  writeFileSync(
    configPath,
    `import { defineConfig } from "prisma/config"; export default defineConfig({schema:${JSON.stringify(resolve("prisma/schema.prisma"))},migrations:{path:${JSON.stringify(migrations)}},datasource:{url:process.env.CATALOG_MIGRATION_URL!}});`,
    { flag: "wx", mode: 0o600 },
  );
  return { directory, configPath };
}
async function main() {
  try {
    const { client, url, ca } = await operatorConnection();
    try {
      const result = await client.query(
        "SELECT count(*)::integer AS n FROM pg_tables WHERE schemaname='goody_verse'",
      );
      if (result.rows[0].n !== 0)
        throw new Error(
          "This initial-launch command requires an empty app schema. Never rerun blindly after a partial migration.",
        );
    } finally {
      await client.end();
    }
    const { directory, configPath } = createMigrationBundle();
    const caPath = resolve(directory, "supabase-ca.crt");
    writeFileSync(caPath, ca, { flag: "wx", mode: 0o600 });
    url.searchParams.set("schema", "goody_verse");
    url.searchParams.set("sslmode", "verify-full");
    url.searchParams.set("sslrootcert", caPath);
    const child = spawnSync(
      process.execPath,
      [
        "node_modules/prisma/build/index.js",
        "migrate",
        "deploy",
        "--config",
        configPath,
      ],
      {
        env: {
          ...process.env,
          CATALOG_MIGRATION_URL: url.toString(),
          CHECKPOINT_DISABLE: "1",
          PRISMA_HIDE_UPDATE_MESSAGE: "1",
        },
        stdio: "pipe",
        windowsHide: true,
      },
    );
    // Suppress native errors because connection diagnostics may contain credentials.
    if (child.status !== 0)
      throw new Error(
        "Migration failed; inspect reviewed history before any retry.",
      );
    const after = await operatorConnection();
    try {
      await verifyCatalogDatabase(after.client);
    } finally {
      await after.client.end();
    }
    console.log(
      "Seven reviewed forward migrations applied; exactly 50 private RLS application tables verified. No bootstrap or deployment performed.",
    );
  } catch {
    console.error(
      "Owner migration stopped. No reset, cleanup or automatic retry was performed. Inspect migration state privately before proceeding.",
    );
    process.exitCode = 1;
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
)
  await main();
