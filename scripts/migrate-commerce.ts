import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { loadEnvFile } from "node:process";
import pg from "pg";

const project = "nsbxedrbzdqikjowbusp";
const migration = "20261206000000_commerce_core";
const expected = [
  "20261129130434_app_foundation",
  "20261129130548_catalog_cms",
  "20261129130628_publication_integrity",
  "20261205000000_shopping_lists",
  "20261205000001_shopping_owner_guards",
  migration,
  "20261208000000_catalog_upload_intents",
];
const tables = [
  "commerce_policies",
  "commerce_policy_revisions",
  "delivery_zones",
  "delivery_zone_revisions",
  "delivery_areas",
  "guest_order_sessions",
  "customer_addresses",
  "orders",
  "order_items",
  "order_events",
  "checkout_receipts",
  "payments",
  "notification_queue",
];
const immutable = [
  "commerce_policy_revisions",
  "delivery_zone_revisions",
  "order_items",
  "order_events",
  "checkout_receipts",
];
const legacySql =
  "SELECT 'users' AS name,count(*)::text AS count FROM goody_verse.users\nUNION ALL\nSELECT 'auth_accounts' AS name,count(*)::text AS count FROM goody_verse.auth_accounts\nUNION ALL\nSELECT 'sessions' AS name,count(*)::text AS count FROM goody_verse.sessions\nUNION ALL\nSELECT 'verification_tokens' AS name,count(*)::text AS count FROM goody_verse.verification_tokens\nUNION ALL\nSELECT 'admin_two_factors' AS name,count(*)::text AS count FROM goody_verse.admin_two_factors\nUNION ALL\nSELECT 'admin_session_assurances' AS name,count(*)::text AS count FROM goody_verse.admin_session_assurances\nUNION ALL\nSELECT 'recovery_codes' AS name,count(*)::text AS count FROM goody_verse.recovery_codes\nUNION ALL\nSELECT 'bootstrap_events' AS name,count(*)::text AS count FROM goody_verse.bootstrap_events\nUNION ALL\nSELECT 'rate_limits' AS name,count(*)::text AS count FROM goody_verse.rate_limits\nUNION ALL\nSELECT 'audit_logs' AS name,count(*)::text AS count FROM goody_verse.audit_logs\nUNION ALL\nSELECT 'media_assets' AS name,count(*)::text AS count FROM goody_verse.media_assets\nUNION ALL\nSELECT 'authors' AS name,count(*)::text AS count FROM goody_verse.authors\nUNION ALL\nSELECT 'categories' AS name,count(*)::text AS count FROM goody_verse.categories\nUNION ALL\nSELECT 'tags' AS name,count(*)::text AS count FROM goody_verse.tags\nUNION ALL\nSELECT 'products' AS name,count(*)::text AS count FROM goody_verse.products\nUNION ALL\nSELECT 'variants' AS name,count(*)::text AS count FROM goody_verse.variants\nUNION ALL\nSELECT 'product_categories' AS name,count(*)::text AS count FROM goody_verse.product_categories\nUNION ALL\nSELECT 'product_tags' AS name,count(*)::text AS count FROM goody_verse.product_tags\nUNION ALL\nSELECT 'product_images' AS name,count(*)::text AS count FROM goody_verse.product_images\nUNION ALL\nSELECT 'collections' AS name,count(*)::text AS count FROM goody_verse.collections\nUNION ALL\nSELECT 'collection_products' AS name,count(*)::text AS count FROM goody_verse.collection_products\nUNION ALL\nSELECT 'inventory_movements' AS name,count(*)::text AS count FROM goody_verse.inventory_movements\nUNION ALL\nSELECT 'homepage_sections' AS name,count(*)::text AS count FROM goody_verse.homepage_sections\nUNION ALL\nSELECT 'banners' AS name,count(*)::text AS count FROM goody_verse.banners\nUNION ALL\nSELECT 'pages' AS name,count(*)::text AS count FROM goody_verse.pages\nUNION ALL\nSELECT 'navigation_menus' AS name,count(*)::text AS count FROM goody_verse.navigation_menus\nUNION ALL\nSELECT 'navigation_items' AS name,count(*)::text AS count FROM goody_verse.navigation_items\nUNION ALL\nSELECT 'settings' AS name,count(*)::text AS count FROM goody_verse.settings\nUNION ALL\nSELECT 'publication_snapshots' AS name,count(*)::text AS count FROM goody_verse.publication_snapshots\nUNION ALL\nSELECT 'content_revisions' AS name,count(*)::text AS count FROM goody_verse.content_revisions\nUNION ALL\nSELECT 'media_usages' AS name,count(*)::text AS count FROM goody_verse.media_usages\nUNION ALL\nSELECT 'carts' AS name,count(*)::text AS count FROM goody_verse.carts\nUNION ALL\nSELECT 'cart_items' AS name,count(*)::text AS count FROM goody_verse.cart_items\nUNION ALL\nSELECT 'wishlists' AS name,count(*)::text AS count FROM goody_verse.wishlists\nUNION ALL\nSELECT 'wishlist_items' AS name,count(*)::text AS count FROM goody_verse.wishlist_items\nUNION ALL\nSELECT 'cart_operations' AS name,count(*)::text AS count FROM goody_verse.cart_operations";
const integritySql = `SELECT
 (SELECT encode(sha256(convert_to(coalesce(string_agg(
   encode(sha256(convert_to((to_jsonb(m)-ARRAY['actor_kind','order_id','guest_order_session_id'])::text,'UTF8')),'hex'),
   '' ORDER BY id),''),'UTF8')),'hex') FROM goody_verse.inventory_movements m) AS ledger,
 (SELECT encode(sha256(convert_to(coalesce(string_agg(id::text||':'||stock::text,'' ORDER BY id),''),'UTF8')),'hex')
  FROM goody_verse.variants) AS stock`;
const target = process.argv[process.argv.indexOf("--target") + 1];
let stage = "configuration";
let connection: pg.Client | undefined;
const digest = (name: string) =>
  createHash("sha256")
    .update(readFileSync(resolve("prisma/migrations", name, "migration.sql")))
    .digest("hex");
async function history(client: pg.Client) {
  const result = await client.query<{
    migration_name: string;
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }>(
    "SELECT migration_name,checksum,finished_at,rolled_back_at FROM goody_verse._prisma_migrations",
  );
  for (const row of result.rows) {
    if (
      !expected.includes(row.migration_name) ||
      (!row.finished_at && !row.rolled_back_at)
    )
      throw new Error();
    if (row.rolled_back_at) continue;
    if (row.checksum !== digest(row.migration_name)) throw new Error();
  }
  const active = result.rows.filter(
    (row) => row.finished_at && !row.rolled_back_at,
  );
  if (
    expected
      .filter((name) => name !== migration)
      .some(
        (name) =>
          active.filter((row) => row.migration_name === name).length !== 1,
      )
  )
    throw new Error();
  if (active.filter((row) => row.migration_name === migration).length > 1)
    throw new Error();
  return active.some((row) => row.migration_name === migration);
}
try {
  if (
    !process.argv.includes("--target") ||
    !["test", "development"].includes(target)
  )
    throw new Error();
  const injected = { ...process.env };
  if (existsSync(".env.local")) {
    if (lstatSync(".env.local").isSymbolicLink()) throw new Error();
    loadEnvFile(".env.local");
    Object.assign(process.env, injected);
  }
  if (process.env.APP_ENV !== "local") throw new Error();
  const development = target === "development";
  const url = new URL(
    (development ? process.env.DIRECT_URL : process.env.TEST_DIRECT_URL) ?? "",
  );
  if (development) {
    if (
      !process.argv.includes("--confirm-project") ||
      process.argv[process.argv.indexOf("--confirm-project") + 1] !== project ||
      url.hostname !== "aws-0-ap-southeast-1.pooler.supabase.com" ||
      url.port !== "5432" ||
      url.pathname !== "/postgres" ||
      decodeURIComponent(url.username) !== "postgres." + project
    )
      throw new Error();
  } else {
    if (
      url.hostname !== "127.0.0.1" ||
      url.port !== "55433" ||
      url.pathname !== "/goody_verse_catalog_test" ||
      decodeURIComponent(url.username) !== "goody_verse_test_setup"
    )
      throw new Error();
    const marker = JSON.parse(
      readFileSync(".local/test-postgres/owner.json", "utf8"),
    ) as Record<string, unknown>;
    if (
      marker.project !== project ||
      marker.workspace !== resolve(".") ||
      marker.port !== 55433
    )
      throw new Error();
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.password ||
    url.hash
  )
    throw new Error();
  for (const key of ["schema", "sslmode", "sslcert", "sslkey", "sslrootcert"])
    url.searchParams.delete(key);
  if (url.search) throw new Error();
  const ca = development
    ? readFileSync(".local/tls/supabase-ca.crt", "utf8")
    : undefined;
  function connect() {
    return new pg.Client({
      connectionString: url.toString(),
      connectionTimeoutMillis: 10000,
      ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
    });
  }
  connection = connect();
  await connection.connect();
  stage = "identity";
  const identity = await connection.query<{ database: string; role: string }>(
    "SELECT current_database() AS database,current_user AS role",
  );
  if (
    identity.rows[0]?.database !==
      (development ? "postgres" : "goody_verse_catalog_test") ||
    identity.rows[0]?.role !==
      (development ? "postgres" : "goody_verse_test_setup")
  )
    throw new Error();
  stage = "six-file-history";
  const found = readdirSync("prisma/migrations")
    .filter((name) => /^\d{14}_/.test(name))
    .sort();
  if (JSON.stringify(found) !== JSON.stringify([...expected].sort()))
    throw new Error();
  const applied = await history(connection);
  stage = "reserved-route-collisions";
  const collisions = await connection.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM goody_verse.pages WHERE slug=ANY($1::text[]) OR published_slug=ANY($1::text[])",
    [["checkout", "track-order", "order-confirmation"]],
  );
  if (collisions.rows[0]?.count !== "0") throw new Error();
  stage = "old-record-inventory";
  const inventory = await connection.query<{
    count: string;
    protected: string;
  }>(
    "SELECT count(*)::text AS count,count(*) FILTER (WHERE c.relrowsecurity)::text AS protected FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relkind='r' AND c.relname<>'_prisma_migrations'",
  );
  const expectedCount = applied ? "50" : "36";
  if (
    inventory.rows[0]?.count !== expectedCount ||
    inventory.rows[0]?.protected !== expectedCount
  )
    throw new Error();
  const countsBefore = (
    await connection.query<{ name: string; count: string }>(legacySql)
  ).rows.sort((left, right) => left.name.localeCompare(right.name));
  const integrityBefore = (
    await connection.query<{ ledger: string; stock: string }>(integritySql)
  ).rows[0];
  if (countsBefore.length !== 36 || !integrityBefore) throw new Error();
  await connection.end();
  connection = undefined;
  if (!applied) {
    stage = "apply-reviewed-forward-migration";
    const code = await new Promise<number | null>((accept, reject) => {
      const child = spawn(
        process.execPath,
        [
          resolve("node_modules/prisma/build/index.js"),
          "migrate",
          "deploy",
          "--config",
          resolve("prisma.catalog.config.ts"),
        ],
        {
          env: {
            ...process.env,
            DIRECT_URL: url.toString(),
            CHECKPOINT_DISABLE: "1",
            PRISMA_HIDE_UPDATE_MESSAGE: "1",
          },
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      child.stdout.resume();
      child.stderr.resume(); // Private engine diagnostics are never forwarded.
      child.on("error", reject);
      child.on("exit", accept);
    });
    if (code !== 0) throw new Error();
  }
  connection = connect();
  await connection.connect();
  stage = "history-and-record-preservation";
  if (!(await history(connection))) throw new Error();
  const countsAfter = (
    await connection.query<{ name: string; count: string }>(legacySql)
  ).rows.sort((left, right) => left.name.localeCompare(right.name));
  const integrityAfter = (
    await connection.query<{ ledger: string; stock: string }>(integritySql)
  ).rows[0];
  if (
    JSON.stringify(countsAfter) !== JSON.stringify(countsBefore) ||
    JSON.stringify(integrityAfter) !== JSON.stringify(integrityBefore)
  )
    throw new Error();
  stage = "new-permissions";
  const verified = await connection.query<{
    name: string;
    rls: boolean;
    readable: boolean;
    insertable: boolean;
    updatable: boolean;
    deletable: boolean;
    browser_access: boolean;
  }>(
    "SELECT c.relname AS name,c.relrowsecurity AS rls,has_table_privilege('goody_verse_runtime',c.oid,'SELECT') AS readable,has_table_privilege('goody_verse_runtime',c.oid,'INSERT') AS insertable,has_table_privilege('goody_verse_runtime',c.oid,'UPDATE') AS updatable,has_table_privilege('goody_verse_runtime',c.oid,'DELETE') AS deletable,EXISTS (SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a LEFT JOIN pg_roles r ON r.oid=a.grantee WHERE a.grantee=0 OR r.rolname IN ('anon','authenticated')) AS browser_access FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relname=ANY($1::text[])",
    [tables],
  );
  if (
    verified.rowCount !== 13 ||
    verified.rows.some(
      (row) =>
        !row.rls ||
        !row.readable ||
        !row.insertable ||
        row.deletable ||
        row.browser_access ||
        row.updatable ===
          [...immutable, "notification_queue"].includes(row.name),
    )
  )
    throw new Error();
  const total = await connection.query<{ count: string; protected: string }>(
    "SELECT count(*)::text AS count,count(*) FILTER (WHERE c.relrowsecurity)::text AS protected FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relkind='r' AND c.relname<>'_prisma_migrations'",
  );
  if (total.rows[0]?.count !== "50" || total.rows[0]?.protected !== "50")
    throw new Error();
  const sequence = await connection.query<{
    can_use: boolean;
    can_set: boolean;
    schema_create: boolean;
    unsafe: boolean;
  }>(
    "SELECT has_sequence_privilege('goody_verse_runtime','goody_verse.orders_number_seq','USAGE') AS can_use,has_sequence_privilege('goody_verse_runtime','goody_verse.orders_number_seq','UPDATE') AS can_set,has_schema_privilege('goody_verse_runtime','goody_verse','CREATE') AS schema_create,(rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS unsafe FROM pg_roles WHERE rolname='goody_verse_runtime'",
  );
  if (
    JSON.stringify(sequence.rows[0]) !==
    JSON.stringify({
      can_use: true,
      can_set: false,
      schema_create: false,
      unsafe: false,
    })
  )
    throw new Error();
  const guards = await connection.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM pg_constraint WHERE connamespace='goody_verse'::regnamespace AND conname=ANY($1::text[]) AND convalidated",
    [
      [
        "inventory_actor_provenance",
        "order_owner_shape",
        "order_state_shape",
        "order_amount_shape",
        "cod_payment_shape",
        "checkout_receipt_shape",
        "unsent_outbox_shape",
      ],
    ],
  );
  if (guards.rows[0]?.count !== "7") throw new Error();
  console.log(
    "Commerce " +
      target +
      " migration verified: 13 new private tables; all 50 RLS-protected; exact runtime grants; no browser/deletion grants; sequence usage only. All 36 prior record counts, stock and ledger fingerprints preserved.",
  );
} catch {
  console.error(
    "Commerce migration stopped (" +
      stage +
      "). Private artifacts preserved; no reset or history edit attempted.",
  );
  process.exitCode = 1;
} finally {
  await connection?.end().catch(() => undefined);
}
