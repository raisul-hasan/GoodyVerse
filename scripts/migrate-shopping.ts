import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { loadEnvFile } from "node:process";
import pg from "pg";

const project = "nsbxedrbzdqikjowbusp";
const migration = "20261205000000_shopping_lists";
const guardMigration = "20261205000001_shopping_owner_guards";
const tables = [
  "carts",
  "cart_items",
  "wishlists",
  "wishlist_items",
  "cart_operations",
];
const target = process.argv[process.argv.indexOf("--target") + 1];
const envPath = resolve(".env.local");
const injected = { ...process.env };
let connection: pg.Client | undefined;
let stage = "configuration";
try {
  if (
    !["test", "development"].includes(target) ||
    !process.argv.includes("--target")
  )
    throw new Error();
  if (existsSync(envPath)) {
    if (lstatSync(envPath).isSymbolicLink()) throw new Error();
    loadEnvFile(envPath);
    Object.assign(process.env, injected);
  }
  if (process.env.APP_ENV !== "local") throw new Error();
  const url = new URL(
    (target === "test"
      ? process.env.TEST_DIRECT_URL
      : process.env.DIRECT_URL) ?? "",
  );
  const development = target === "development";
  if (development) {
    if (
      process.argv[process.argv.indexOf("--confirm-project") + 1] !== project ||
      !process.argv.includes("--confirm-project") ||
      url.hostname !== "aws-0-ap-southeast-1.pooler.supabase.com" ||
      url.port !== "5432" ||
      url.pathname !== "/postgres" ||
      decodeURIComponent(url.username) !== `postgres.${project}`
    )
      throw new Error();
  } else {
    if (
      url.hostname !== "127.0.0.1" ||
      url.port !== "55432" ||
      url.pathname !== "/goody_verse_test" ||
      decodeURIComponent(url.username) !== "goody_verse_test_setup"
    )
      throw new Error();
    const marker = JSON.parse(
      readFileSync(".local/test-postgres/owner.json", "utf8"),
    ) as Record<string, unknown>;
    if (
      marker.project !== project ||
      marker.workspace !== resolve(".") ||
      marker.port !== 55432
    )
      throw new Error();
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.password ||
    url.hash
  )
    throw new Error();
  for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert", "schema"])
    url.searchParams.delete(key);
  if (url.search) throw new Error();
  const ca = development
    ? readFileSync(".local/tls/supabase-ca.crt", "utf8")
    : undefined;
  connection = new pg.Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 10000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  });
  stage = "database-identity";
  await connection.connect();
  const identity = await connection.query<{ database: string; role: string }>(
    "SELECT current_database() AS database,current_user AS role",
  );
  if (
    identity.rows[0]?.database !==
      (development ? "postgres" : "goody_verse_test") ||
    identity.rows[0]?.role !==
      (development ? "postgres" : "goody_verse_test_setup")
  )
    throw new Error();
  stage = "migration-history";
  const history = await connection.query<{
    migration_name: string;
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }>(
    "SELECT migration_name,checksum,finished_at,rolled_back_at FROM goody_verse._prisma_migrations",
  );
  const expected = readdirSync("prisma/migrations").filter((name) =>
    /^\d{14}_/.test(name),
  );
  if (
    expected.length !== 5 ||
    !expected.includes(migration) ||
    !expected.includes(guardMigration)
  )
    throw new Error();
  for (const record of history.rows) {
    if (
      !expected.includes(record.migration_name) ||
      (!record.finished_at && !record.rolled_back_at)
    )
      throw new Error();
    // Prisma retains resolved failed attempts; only active successful rows describe applied SQL.
    if (record.rolled_back_at) continue;
    const digest = createHash("sha256")
      .update(
        readFileSync(
          `prisma/migrations/${record.migration_name}/migration.sql`,
        ),
      )
      .digest("hex");
    if (digest !== record.checksum) throw new Error();
  }
  if (
    history.rows.filter(
      (row) =>
        row.finished_at &&
        !row.rolled_back_at &&
        row.migration_name !== migration &&
        row.migration_name !== guardMigration,
    ).length !== 3
  )
    throw new Error();
  stage = "cms-collision";
  const collision = await connection.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM goody_verse.pages WHERE slug='favorites' OR published_slug='favorites'",
  );
  if (collision.rows[0]?.count !== "0") throw new Error();
  stage = "existing-rls";
  const existing = await connection.query<{ count: string; safe: boolean }>(
    "SELECT count(*)::text AS count,bool_and(relrowsecurity) AS safe FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relkind='r' AND c.relname<>'_prisma_migrations'",
  );
  const alreadyApplied = history.rows.some(
    (row) =>
      row.migration_name === migration &&
      row.finished_at &&
      !row.rolled_back_at,
  );
  if (
    existing.rows[0]?.count !== (alreadyApplied ? "36" : "31") ||
    !existing.rows[0]?.safe
  )
    throw new Error();
  await connection.end();
  connection = undefined;
  const guardsApplied = history.rows.some(
    (row) =>
      row.migration_name === guardMigration &&
      row.finished_at &&
      !row.rolled_back_at,
  );
  if (!alreadyApplied || !guardsApplied) {
    stage = "apply-forward-migration";
    const code = await new Promise<number | null>((accept, reject) => {
      const child = spawn(
        process.execPath,
        [
          resolve("node_modules/prisma/build/index.js"),
          "migrate",
          "deploy",
          "--config",
          resolve("prisma7.config.ts"),
        ],
        {
          env: {
            ...process.env,
            DIRECT_URL: url.toString(),
            CHECKPOINT_DISABLE: "1",
          },
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      // Native diagnostics can contain connection details. Consume privately, never forward them.
      child.stdout.resume();
      child.stderr.resume();
      child.on("error", reject);
      child.on("exit", accept);
    });
    if (code !== 0) throw new Error();
  }
  connection = new pg.Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 10000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  });
  await connection.connect();
  stage = "new-table-permissions";
  const verified = await connection.query<{
    name: string;
    rls: boolean;
    readable: boolean;
    deletable: boolean;
    public_access: boolean;
  }>(
    "SELECT c.relname AS name,c.relrowsecurity AS rls,has_table_privilege('goody_verse_runtime',c.oid,'SELECT') AS readable,has_table_privilege('goody_verse_runtime',c.oid,'DELETE') AS deletable,EXISTS (SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE a.grantee=0) AS public_access FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relname=ANY($1::text[])",
    [tables],
  );
  if (
    verified.rowCount !== 5 ||
    verified.rows.some(
      (row) =>
        !row.rls ||
        !row.readable ||
        row.public_access ||
        row.deletable !== ["cart_items", "wishlist_items"].includes(row.name),
    )
  )
    throw new Error();
  const guards = await connection.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM pg_constraint WHERE connamespace='goody_verse'::regnamespace AND conname IN ('cart_owner_complete','wishlist_owner_complete') AND convalidated",
  );
  if (guards.rows[0]?.count !== "2") throw new Error();
  console.log(
    `Shopping ${target} migration verified: five private tables, RLS, restricted runtime and public denial. Existing records preserved.`,
  );
} catch {
  console.error(
    `Shopping migration stopped (${stage}). Private artifacts preserved; no reset attempted.`,
  );
  process.exitCode = 1;
} finally {
  await connection?.end().catch(() => undefined);
}
