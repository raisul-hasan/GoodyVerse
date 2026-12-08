import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { z } from "zod";
import type pg from "pg";
import { operatorConnection } from "./setup-catalog-production";
import { getStorageProvider } from "../src/server/media/service";
import type { StorageProvider } from "../src/server/media/providers/storage-provider";
import {
  validateObjectKey,
  maxImageObjectBytes,
} from "../src/server/media/schemas";

const maximumBackupBytes = 256 * 1024 * 1024;
const fileSchema = z.strictObject({
  key: z.string(),
  bytes: z.string().max(maxImageObjectBytes * 2),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export const backupPayloadSchema = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  database: z.string(),
  databaseSha256: z.string().regex(/^[a-f0-9]{64}$/),
  files: z.array(fileSchema).max(50000),
});
export type BackupPayload = z.infer<typeof backupPayloadSchema>;
const digest = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
function encryptionKey(value: string) {
  const key = Buffer.from(value, "base64");
  if (key.length !== 32 || key.toString("base64") !== value)
    throw new Error("A separate canonical 32-byte backup key is required.");
  return key;
}
export function encryptBackup(payload: BackupPayload, keyText: string) {
  backupPayloadSchema.parse(payload);
  const bytes = Buffer.from(JSON.stringify(payload));
  if (bytes.length > maximumBackupBytes)
    throw new Error(
      "Backup exceeds the bounded local export size; retain the last backup and review a streaming export plan.",
    );
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", encryptionKey(keyText), iv),
    header = Buffer.from("GVBACKUP1");
  cipher.setAAD(header);
  const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([header, iv, cipher.getAuthTag(), encrypted]);
}
export function decryptBackup(
  bytes: Uint8Array,
  keyText: string,
): BackupPayload {
  try {
    const buffer = Buffer.from(bytes);
    if (
      buffer.length < 37 ||
      buffer.length > maximumBackupBytes + 37 ||
      buffer.subarray(0, 9).toString() !== "GVBACKUP1"
    )
      throw new Error();
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(keyText),
      buffer.subarray(9, 21),
    );
    decipher.setAAD(buffer.subarray(0, 9));
    decipher.setAuthTag(buffer.subarray(21, 37));
    const payload = backupPayloadSchema.parse(
      JSON.parse(
        Buffer.concat([
          decipher.update(buffer.subarray(37)),
          decipher.final(),
        ]).toString("utf8"),
      ),
    );
    const dump = Buffer.from(payload.database, "base64");
    if (
      dump.toString("base64") !== payload.database ||
      digest(dump) !== payload.databaseSha256
    )
      throw new Error();
    const keys = new Set<string>();
    for (const file of payload.files) {
      validateObjectKey(file.key);
      const bytes = Buffer.from(file.bytes, "base64");
      if (
        keys.has(file.key) ||
        !bytes.length ||
        bytes.length > maxImageObjectBytes ||
        bytes.toString("base64") !== file.bytes ||
        digest(bytes) !== file.sha256
      )
        throw new Error();
      keys.add(file.key);
    }
    return payload;
  } catch {
    throw new Error("Backup authentication or integrity verification failed.");
  }
}
export function postgresTool(
  name: "pg_dump" | "pg_restore",
  url: URL,
  caPath?: string,
  input?: Uint8Array,
) {
  const local = url.hostname === "127.0.0.1" && url.port === "55433";
  const ciContainer =
    local &&
    process.platform === "linux" &&
    process.env.CI === "true" &&
    process.env.GITHUB_ACTIONS === "true";
  if (!local && !caPath) throw new Error("Verified database TLS is required.");
  const executable = ciContainer
    ? "docker"
    : process.platform === "win32"
      ? resolve("C:/Program Files/PostgreSQL/18/bin", name + ".exe")
      : name;
  const env = {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: ciContainer ? "5432" : url.port,
    PGDATABASE: url.pathname.slice(1),
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: local ? "disable" : "verify-full",
    ...(caPath ? { PGSSLROOTCERT: caPath } : {}),
    PGCONNECT_TIMEOUT: "10",
  };
  const args =
    name === "pg_dump"
      ? ["--format=custom", "--schema=goody_verse", "--no-owner"]
      : [
          "--dbname",
          url.pathname.slice(1),
          "--no-owner",
          "--exit-on-error",
          "--single-transaction",
        ];
  const commandArgs = ciContainer
    ? [
        "exec",
        "--interactive",
        ...[
          "PGHOST",
          "PGPORT",
          "PGDATABASE",
          "PGUSER",
          "PGPASSWORD",
          "PGSSLMODE",
          "PGCONNECT_TIMEOUT",
        ].flatMap((name) => ["--env", name]),
        "goody-verse-isolated-test",
        name,
        ...args,
      ]
    : args;
  const child = spawnSync(executable, commandArgs, {
    env,
    input: input ? Buffer.from(input) : undefined,
    encoding: "buffer",
    maxBuffer: maximumBackupBytes,
    windowsHide: true,
  });
  if (child.status !== 0)
    throw new Error(
      "Database backup tool failed. Its private diagnostics were suppressed; no automatic overwrite or retry occurred.",
    );
  return child.stdout;
}
export async function collectBackup(
  client: pg.Client,
  dump: Uint8Array,
  storage: StorageProvider,
): Promise<BackupPayload> {
  const rows = await client.query<{ object_key: string; renditions: unknown }>(
    "SELECT object_key,renditions FROM goody_verse.media_assets WHERE status IN ('ready','archived') ORDER BY id",
  );
  const keys = new Set<string>();
  for (const row of rows.rows) {
    keys.add(row.object_key);
    const renditions = z
      .array(z.object({ key: z.string() }))
      .parse(row.renditions);
    for (const rendition of renditions) keys.add(rendition.key);
  }
  const files: BackupPayload["files"] = [];
  let total = dump.byteLength;
  for (const key of keys) {
    validateObjectKey(key);
    const bytes = await storage.download(key);
    if (bytes.byteLength > maxImageObjectBytes) throw new Error();
    total += Math.ceil((bytes.byteLength * 4) / 3);
    if (total > maximumBackupBytes - 1024 * 1024)
      throw new Error(
        "Backup size limit reached; no partial backup published.",
      );
    files.push({
      key,
      bytes: Buffer.from(bytes).toString("base64"),
      sha256: digest(bytes),
    });
  }
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    database: Buffer.from(dump).toString("base64"),
    databaseSha256: digest(dump),
    files,
  };
}
async function main() {
  const key = process.env.CATALOG_BACKUP_KEY ?? "";
  encryptionKey(key);
  if (
    Object.entries(process.env).some(
      ([name, value]) =>
        /SECRET|PEPPER|ENCRYPTION_KEY/.test(name) && value === key,
    )
  )
    throw new Error("The backup key must be independent.");
  const owner = await operatorConnection();
  try {
    const directory = resolve(".local/catalog-backups");
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    const caPath = resolve(directory, randomUUID() + ".crt");
    writeFileSync(caPath, owner.ca, { flag: "wx", mode: 0o600 });
    const dump = postgresTool("pg_dump", owner.url, caPath);
    const payload = await collectBackup(
      owner.client,
      dump,
      getStorageProvider(),
    );
    const file = resolve(
      directory,
      new Date().toISOString().replace(/[:.]/g, "-") +
        "-" +
        randomUUID() +
        ".gvbackup",
    );
    writeFileSync(file, encryptBackup(payload, key), {
      flag: "wx",
      mode: 0o600,
    });
    console.log(
      "Encrypted database and processed-image backup saved under .local/catalog-backups. Keep the separate key offline; no plaintext dump was written.",
    );
  } finally {
    await owner.client.end();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
)
  main().catch(() => {
    console.error(
      "Catalog backup stopped. Last successful backups remain untouched; verify private configuration, capacity and image availability.",
    );
    process.exitCode = 1;
  });
