import pg from "pg";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve, dirname, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  decryptBackup,
  postgresTool,
  type BackupPayload,
} from "./backup-catalog";

export function ownedRestoreConnection(raw: string | undefined) {
  const marker = JSON.parse(
    readFileSync(".local/test-postgres/owner.json", "utf8"),
  ) as Record<string, unknown>;
  const url = new URL(raw ?? "");
  if (
    process.env.APP_ENV !== "local" ||
    marker.workspace !== resolve(".") ||
    marker.port !== 55433 ||
    marker.project !== "nsbxedrbzdqikjowbusp" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "55433" ||
    url.pathname !== "/goody_verse_catalog_test" ||
    decodeURIComponent(url.username) !== "goody_verse_test_setup" ||
    !url.password ||
    url.search ||
    url.hash
  )
    throw new Error("Owned local restore cluster verification failed.");
  return url;
}
export async function restoreIntoNewOwnedDatabase(
  payload: BackupPayload,
  source: URL,
) {
  ownedRestoreConnection(source.toString());
  const name =
    "goody_verse_catalog_restore_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({
    connectionString: source.toString(),
    connectionTimeoutMillis: 5000,
  });
  await admin.connect();
  try {
    const sql = await admin.query(
      "SELECT format('CREATE DATABASE %I',$1::text) AS sql",
      [name],
    );
    await admin.query(sql.rows[0].sql);
    const comment = await admin.query(
      "SELECT format('COMMENT ON DATABASE %I IS %L',$1::text,$2::text) AS sql",
      [name, `Goody Verse owned catalog restore ${resolve(".")}`],
    );
    await admin.query(comment.rows[0].sql);
  } finally {
    await admin.end();
  }
  const target = new URL(source);
  target.pathname = "/" + name;
  postgresTool(
    "pg_restore",
    target,
    undefined,
    Buffer.from(payload.database, "base64"),
  );
  const base = resolve(".local/catalog-restores", name);
  mkdirSync(base, { recursive: true, mode: 0o700 });
  for (const file of payload.files) {
    const path = resolve(base, file.key);
    if (!path.startsWith(base + sep)) throw new Error();
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(path, Buffer.from(file.bytes, "base64"), {
      flag: "wx",
      mode: 0o600,
    });
  }
  const client = new pg.Client({
    connectionString: target.toString(),
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    const n = await client.query(
      "SELECT count(*)::integer AS n,count(*) FILTER(WHERE rowsecurity)::integer AS secured FROM pg_tables WHERE schemaname='goody_verse' AND tablename<>'_prisma_migrations'",
    );
    if (n.rows[0].n !== 50 || n.rows[0].secured !== 50)
      throw new Error(
        "Restored schema verification failed; artifacts preserved.",
      );
  } finally {
    await client.end();
  }
  return { name, url: target, mediaDirectory: base };
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const index = process.argv.indexOf("--file"),
      file = index < 0 ? "" : process.argv[index + 1];
    if (!process.argv.includes("--new-local-database") || !file)
      throw new Error();
    const source = ownedRestoreConnection(process.env.TEST_DIRECT_URL);
    const payload = decryptBackup(
      readFileSync(resolve(file)),
      process.env.CATALOG_BACKUP_KEY ?? "",
    );
    const restored = await restoreIntoNewOwnedDatabase(payload, source);
    console.log(
      `Backup restored only into newly created owned database ${restored.name}; images are isolated under .local/catalog-restores. No existing database or storage was overwritten.`,
    );
  } catch {
    console.error(
      "Local recovery verification stopped. No existing target was overwritten; partial new artifacts remain for inspection.",
    );
    process.exitCode = 1;
  }
}
