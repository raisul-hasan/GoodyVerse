import pg from "pg";
import { X509Certificate } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkCatalogRelease } from "./check-catalog-release";
import { productionDatabaseUrl } from "../src/server/config/deployment";

export function operatorConfiguration() {
  const target = checkCatalogRelease();
  const value = (flag: string) => {
    const i = process.argv.indexOf(flag);
    return i < 0 ? undefined : process.argv[i + 1];
  };
  if (
    value("--confirm-project") !== target.supabaseProjectId ||
    value("--confirm-site") !== target.siteId ||
    process.env.NETLIFY === "true"
  )
    throw new Error(
      "Explicit owner target confirmation is required outside hosting.",
    );
  const url = productionDatabaseUrl(process.env.DIRECT_URL, true);
  const ca = Buffer.from(
    process.env.DATABASE_CA_CERT_BASE64 ?? "",
    "base64",
  ).toString("utf8");
  new X509Certificate(ca);
  return { target, url, ca };
}
export async function operatorConnection() {
  const config = operatorConfiguration();
  const client = new pg.Client({
    connectionString: config.url.toString(),
    ssl: { ca: config.ca, rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
    query_timeout: 10000,
  });
  await client.connect();
  try {
    const r = await client.query(
      "SELECT current_database() AS db,current_user AS identity,current_setting('server_version_num')::integer AS version",
    );
    if (
      r.rows[0].db !== "postgres" ||
      r.rows[0].identity !== "postgres" ||
      r.rows[0].version < 170000 ||
      r.rows[0].version >= 190000
    )
      throw new Error();
    return { ...config, client };
  } catch {
    await client.end();
    throw new Error("The production database identity was not verified.");
  }
}
export async function setupCatalogProduction() {
  const { target, client } = await operatorConnection();
  try {
    const inventory = await client.query(
      "SELECT count(*)::integer AS n FROM pg_tables WHERE schemaname IN ('goody_verse','public')",
    );
    if (inventory.rows[0].n !== 0)
      throw new Error("Setup requires the confirmed empty application target.");
    const runtime = productionDatabaseUrl(process.env.DATABASE_URL);
    const marker = `Goody Verse catalog production ${target.supabaseProjectId}`;
    const roles = await client.query(
      "SELECT (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS unsafe,shobj_description(oid,'pg_authid') AS marker FROM pg_roles WHERE rolname='goody_verse_runtime'",
    );
    if (roles.rowCount) {
      if (roles.rows[0].unsafe || roles.rows[0].marker !== marker)
        throw new Error("An unowned runtime role already exists.");
    } else {
      const sql = await client.query(
        "SELECT format('CREATE ROLE goody_verse_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 10 PASSWORD %L', $1::text) AS sql",
        [decodeURIComponent(runtime.password)],
      );
      await client.query(sql.rows[0].sql);
      const comment = await client.query(
        "SELECT format('COMMENT ON ROLE goody_verse_runtime IS %L',$1::text) AS sql",
        [marker],
      );
      await client.query(comment.rows[0].sql);
    }
    await client.query(
      "GRANT CONNECT ON DATABASE postgres TO goody_verse_runtime",
    );
    for (const [id, limit, types] of [
      ["goody-verse-media", 6_000_000, ["image/webp"]],
      [
        "goody-verse-quarantine",
        10_000_000,
        ["image/jpeg", "image/png", "image/webp"],
      ],
    ] as const) {
      const headers = {
        apikey: process.env.SUPABASE_SECRET_KEY ?? "",
        "content-type": "application/json",
      };
      const base = `https://${target.supabaseProjectId}.supabase.co/storage/v1/bucket`;
      const existing = await fetch(base + "/" + id, {
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (existing.ok) {
        const data: unknown = await existing.json();
        if (
          !data ||
          typeof data !== "object" ||
          !("public" in data) ||
          data.public !== false ||
          !("file_size_limit" in data) ||
          Number(data.file_size_limit) !== limit ||
          !("allowed_mime_types" in data) ||
          JSON.stringify(data.allowed_mime_types) !== JSON.stringify(types)
        )
          throw new Error(
            "Existing bucket configuration differs from the approved private policy.",
          );
      } else {
        await existing.body?.cancel();
        if (existing.status !== 404 && existing.status !== 400)
          throw new Error();
        const created = await fetch(base, {
          method: "POST",
          headers,
          body: JSON.stringify({
            id,
            name: id,
            public: false,
            file_size_limit: limit,
            allowed_mime_types: types,
          }),
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
        await created.body?.cancel();
        if (!created.ok)
          throw new Error("Private bucket creation did not complete.");
      }
    }
    console.log(
      "Confirmed empty production target: restricted runtime role and two private buckets prepared. No migrations or administrator created.",
    );
  } finally {
    await client.end();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  setupCatalogProduction().catch(() => {
    console.error(
      "Owner setup stopped. Review the exact confirmed target and private configuration; partial setup is preserved. No raw provider errors are printed.",
    );
    process.exitCode = 1;
  });
}
