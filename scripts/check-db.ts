import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import pg from "pg";

const workspace = resolve(import.meta.dirname, "..");
const cluster = resolve(workspace, ".local/test-postgres");
const data = resolve(cluster, "data");
const markerPath = resolve(cluster, "owner.json");
const envPath = resolve(workspace, ".env.local");
const binaries = "C:/Program Files/PostgreSQL/18/bin";
const setupRole = "goody_verse_test_setup";
const runtimeRole = "goody_verse_runtime";
const port = 55433;
const marker = { project: "nsbxedrbzdqikjowbusp", workspace, port };

if (existsSync(envPath)) loadEnvFile(envPath);
if (process.env.APP_ENV !== "local")
  throw new Error("Local development configuration is required.");

function localUrl(name: string, user: string, password: string) {
  const url = new URL(`postgresql://127.0.0.1:${port}/${name}`);
  url.username = user;
  url.password = password;
  return url.toString();
}

function persist(
  name: "TEST_DIRECT_URL" | "TEST_DATABASE_URL" | "DATABASE_URL",
  value: string,
) {
  const current = readFileSync(envPath, "utf8");
  const pattern = new RegExp(`^${name}=.*$`, "m");
  const line = `${name}=${value}`;
  writeFileSync(
    envPath,
    pattern.test(current)
      ? current.replace(pattern, () => line)
      : `${current}\n${line}\n`,
    { mode: 0o600 },
  );
  process.env[name] = value;
}

function checkedTestUrl(raw: string | undefined, runtime: boolean) {
  if (!raw)
    throw new Error("Dedicated test connection configuration is required.");
  const url = new URL(raw);
  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== String(port) ||
    url.pathname !== "/goody_verse_catalog_test" ||
    decodeURIComponent(url.username) !== (runtime ? runtimeRole : setupRole) ||
    !url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("Refusing an unexpected local test database target.");
  }
  return url;
}

function verifyMarker() {
  if (
    !existsSync(markerPath) ||
    JSON.stringify(JSON.parse(readFileSync(markerPath, "utf8"))) !==
      JSON.stringify(marker)
  ) {
    throw new Error("Local test instance ownership could not be verified.");
  }
}

async function native(
  name: string,
  args: string[],
  env: NodeJS.ProcessEnv = process.env,
  input?: string,
  executable = resolve(binaries, `${name}.exe`),
) {
  return new Promise<void>((accept, reject) => {
    const child = spawn(executable, args, {
      env,
      windowsHide: true,
      // PostgreSQL inherits pg_ctl handles on Windows. NUL handles let the setup
      // command exit normally while the task-owned server continues in the background.
      stdio: name === "pg_ctl" ? "ignore" : ["pipe", "pipe", "pipe"],
    });
    // Native tools can include credentials in errors: never forward their raw output.
    let diagnostic = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      diagnostic = (diagnostic + chunk.toString()).slice(-6000);
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      diagnostic = (diagnostic + chunk.toString()).slice(-6000);
    });
    child.on("error", () => reject(new Error(`Unable to start ${name}.`)));
    child.on("exit", (code) => {
      if (code === 0) {
        accept();
        return;
      }
      for (const [key, value] of Object.entries(env)) {
        if (
          !value ||
          !/SECRET|PASSWORD|PEPPER|ENCRYPTION|DATABASE_URL|DIRECT_URL/i.test(
            key,
          )
        )
          continue;
        diagnostic = diagnostic.split(value).join("[redacted]");
        try {
          const password = decodeURIComponent(new URL(value).password);
          if (password)
            diagnostic = diagnostic.split(password).join("[redacted]");
        } catch {
          /* Non-URL secrets were already redacted. */
        }
      }
      diagnostic = diagnostic.replace(
        /postgres(?:ql)?:\/\/[^\s]+/gi,
        "[redacted connection]",
      );
      console.error(`${name} diagnostic: ${diagnostic.trim()}`);
      reject(
        new Error(
          `${name} failed (exit ${code ?? "unknown"}); artifacts preserved.`,
        ),
      );
    });
    child.stdin?.on("error", () => {});
    child.stdin?.end(input);
  });
}

async function portAvailable() {
  await new Promise<void>((accept, reject) => {
    const server = createServer();
    server.once("error", () =>
      reject(
        new Error(
          "The dedicated test port is occupied; no existing process was changed.",
        ),
      ),
    );
    server.listen(port, "127.0.0.1", () => server.close(() => accept()));
  });
}

async function localServerRunning(): Promise<boolean> {
  return new Promise((accept, reject) => {
    const child = spawn(
      resolve(binaries, "pg_ctl.exe"),
      ["-D", data, "status"],
      {
        windowsHide: true,
        stdio: "ignore",
      },
    );
    child.on("error", () =>
      reject(
        new Error("Unable to inspect the task-owned PostgreSQL instance."),
      ),
    );
    child.on("exit", (code) => {
      if (code === 0) accept(true);
      else if (code === 3) accept(false);
      else
        reject(
          new Error(
            "PostgreSQL instance status could not be verified; artifacts preserved.",
          ),
        );
    });
  });
}

async function withClient<T>(
  connectionString: string,
  task: (client: pg.Client) => Promise<T>,
) {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    return await task(client);
  } finally {
    await client.end();
  }
}

async function verifyLocal() {
  verifyMarker();
  const direct = checkedTestUrl(process.env.TEST_DIRECT_URL, false);
  const runtime = checkedTestUrl(process.env.TEST_DATABASE_URL, true);
  await withClient(direct.toString(), async (client) => {
    const result = await client.query<{
      data_directory: string;
      listen_addresses: string;
      port: string;
    }>(
      "SELECT current_setting('data_directory') AS data_directory, current_setting('listen_addresses') AS listen_addresses, current_setting('port') AS port",
    );
    const row = result.rows[0];
    if (
      !row ||
      resolve(row.data_directory) !== data ||
      row.listen_addresses !== "127.0.0.1" ||
      row.port !== String(port)
    )
      throw new Error("Test server identity mismatch.");
    const auth = await client.query<{ unsafe: string }>(
      "SELECT count(*)::text AS unsafe FROM pg_hba_file_rules WHERE error IS NOT NULL OR (type IN ('host', 'hostssl', 'hostnossl', 'local') AND auth_method <> 'scram-sha-256')",
    );
    if (auth.rows[0]?.unsafe !== "0")
      throw new Error("Test authentication configuration is unsafe.");
  });
  await withClient(runtime.toString(), async (client) => {
    const result = await client.query<{
      current_user: string;
      current_database: string;
      privileged: boolean;
    }>(
      "SELECT current_user, current_database(), (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS privileged FROM pg_roles WHERE rolname = current_user",
    );
    const row = result.rows[0];
    if (
      !row ||
      row.current_user !== runtimeRole ||
      row.current_database !== "goody_verse_catalog_test" ||
      row.privileged
    )
      throw new Error("Runtime role is not restricted.");
  });
  const wrong = new URL(runtime);
  wrong.password = randomBytes(32).toString("base64url");
  let denied = false;
  try {
    await withClient(wrong.toString(), async () => {});
  } catch (error) {
    denied =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "28P01";
  }
  if (!denied) throw new Error("Wrong-password denial was not verified.");
  console.log(
    "Local test instance: ownership, loopback binding, SCRAM and restricted runtime verified; wrong password denied.",
  );
}

async function setupLocal() {
  if (!existsSync(cluster))
    throw new Error("Run the approved PowerShell setup entry point first.");
  if (!existsSync(markerPath)) {
    if (readdirSync(cluster).length)
      throw new Error("Refusing an unmarked nonempty test directory.");
    if (process.env.TEST_DIRECT_URL || process.env.TEST_DATABASE_URL)
      throw new Error(
        "Existing test credentials require a reviewed ownership check.",
      );
    writeFileSync(markerPath, JSON.stringify(marker), {
      flag: "wx",
      mode: 0o600,
    });
    persist(
      "TEST_DIRECT_URL",
      localUrl(
        "goody_verse_catalog_test",
        setupRole,
        randomBytes(32).toString("base64url"),
      ),
    );
    persist(
      "TEST_DATABASE_URL",
      localUrl(
        "goody_verse_catalog_test",
        runtimeRole,
        randomBytes(32).toString("base64url"),
      ),
    );
  }
  verifyMarker();
  const direct = checkedTestUrl(process.env.TEST_DIRECT_URL, false);
  const runtime = checkedTestUrl(process.env.TEST_DATABASE_URL, true);
  if (!existsSync(resolve(data, "PG_VERSION"))) {
    if (existsSync(data))
      throw new Error(
        "Incomplete initialization preserved; review it before retrying.",
      );
    await portAvailable();
    const passwordPath = resolve(cluster, "bootstrap-password");
    writeFileSync(passwordPath, `${decodeURIComponent(direct.password)}\n`, {
      flag: "wx",
      mode: 0o600,
    });
    await native("initdb", [
      "-D",
      data,
      "--username",
      setupRole,
      "--auth=scram-sha-256",
      "--encoding=UTF8",
      "--locale=C",
      "--no-clean",
      "--pwfile",
      passwordPath,
    ]);
  }
  // A crash/reboot can leave postmaster.pid behind. Let PostgreSQL validate its own
  // stale PID during normal start; never delete PID/data files or infer liveness from existence.
  if (!(await localServerRunning())) {
    writeFileSync(
      resolve(data, "postgresql.auto.conf"),
      [
        "listen_addresses = '127.0.0.1'",
        `port = ${port}`,
        "max_connections = 30",
        "shared_buffers = '32MB'",
        "password_encryption = 'scram-sha-256'",
        "log_statement = 'none'",
        "log_min_error_statement = 'panic'",
        "log_parameter_max_length_on_error = 0",
        "log_parameter_max_length = 0",
        "timezone = 'UTC'",
        "",
      ].join("\n"),
      { mode: 0o600 },
    );
    await portAvailable();
    await native("pg_ctl", [
      "-D",
      data,
      "-l",
      resolve(cluster, "server.log"),
      "-w",
      "-t",
      "30",
      "start",
    ]);
  }
  const postgres = new URL(direct);
  postgres.pathname = "/postgres";
  await withClient(postgres.toString(), async (client) => {
    const identity = await client.query<{ dir: string }>(
      "SELECT current_setting('data_directory') AS dir",
    );
    if (resolve(identity.rows[0]?.dir ?? "") !== data)
      throw new Error("Refusing an unexpected local server.");
    const roles = await client.query(
      "SELECT rolname FROM pg_roles WHERE rolname = $1",
      [runtimeRole],
    );
    if (!roles.rowCount) {
      // PostgreSQL format(%L) quotes the generated secret; only structural setup DDL uses this path.
      const ddl = await client.query<{ sql: string }>(
        "SELECT format('CREATE ROLE goody_verse_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L', $1::text) AS sql",
        [decodeURIComponent(runtime.password)],
      );
      await client.query(ddl.rows[0].sql);
    }
    const databases = await client.query<{ datname: string }>(
      "SELECT datname FROM pg_database WHERE datname IN ('goody_verse_catalog_test', 'goody_verse_catalog_shadow')",
    );
    const names = new Set(databases.rows.map((row) => row.datname));
    if (!names.has("goody_verse_catalog_test"))
      await client.query(
        "CREATE DATABASE goody_verse_catalog_test OWNER goody_verse_test_setup",
      );
    if (!names.has("goody_verse_catalog_shadow"))
      await client.query(
        "CREATE DATABASE goody_verse_catalog_shadow OWNER goody_verse_test_setup",
      );
  });
  await migrateLocal();
}

async function migrateLocal() {
  await verifyLocal();
  await native(
    "Prisma",
    [
      resolve(workspace, "node_modules/prisma/build/index.js"),
      "migrate",
      "deploy",
      "--config",
      resolve(workspace, "prisma.catalog.config.ts"),
    ],
    { ...process.env, DIRECT_URL: process.env.TEST_DIRECT_URL },
    undefined,
    process.execPath,
  );
  console.log(
    "Local forward migrations applied; existing test records preserved.",
  );
}

async function checkDevelopment(setupRuntime = false) {
  if (process.env.BOOTSTRAP_CONFIRM_PROJECT_ID !== marker.project)
    throw new Error("Development project confirmation is required.");
  const url = new URL(process.env.DIRECT_URL ?? "");
  if (
    url.hostname !== "aws-0-ap-southeast-1.pooler.supabase.com" ||
    decodeURIComponent(url.username) !== `postgres.${marker.project}` ||
    url.port !== "5432" ||
    url.pathname !== "/postgres"
  )
    throw new Error("Unexpected development target.");
  for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert"])
    url.searchParams.delete(key);
  const client = new pg.Client({
    connectionString: url.toString(),
    ssl: {
      ca: readFileSync(
        resolve(workspace, ".local/tls/supabase-ca.crt"),
        "utf8",
      ),
      rejectUnauthorized: true,
    },
    connectionTimeoutMillis: 10000,
  });
  try {
    await client.connect();
    const result = await client.query<{ database: string; role: string }>(
      "SELECT current_database() AS database, current_user AS role",
    );
    if (
      result.rows[0]?.database !== "postgres" ||
      result.rows[0]?.role !== "postgres"
    )
      throw new Error("Development database identity mismatch.");
    if (setupRuntime) {
      const role = await client.query<{
        description: string | null;
        privileged: boolean;
      }>(
        "SELECT shobj_description(oid, 'pg_authid') AS description, (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS privileged FROM pg_roles WHERE rolname = 'goody_verse_runtime'",
      );
      const ownership = `Goody Verse development ${marker.project}; feat/working-app`;
      if (
        role.rowCount &&
        (role.rows[0].description !== ownership ||
          role.rows[0].privileged ||
          !process.env.DATABASE_URL)
      ) {
        throw new Error(
          "Existing development runtime role ownership/configuration is not verified.",
        );
      }
      let runtime: URL;
      if (process.env.DATABASE_URL) {
        runtime = new URL(process.env.DATABASE_URL);
        if (
          runtime.hostname !== url.hostname ||
          runtime.port !== url.port ||
          runtime.pathname !== url.pathname ||
          decodeURIComponent(runtime.username) !==
            `goody_verse_runtime.${marker.project}` ||
          !runtime.password ||
          runtime.search ||
          runtime.hash
        )
          throw new Error("Unexpected runtime configuration.");
      } else {
        runtime = new URL(url);
        runtime.username = `goody_verse_runtime.${marker.project}`;
        runtime.password = randomBytes(32).toString("base64url");
        runtime.search = "";
        persist("DATABASE_URL", runtime.toString());
      }
      if (!role.rowCount) {
        const ddl = await client.query<{ sql: string }>(
          "SELECT format('CREATE ROLE goody_verse_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 10 PASSWORD %L', $1::text) AS sql",
          [decodeURIComponent(runtime.password)],
        );
        await client.query("BEGIN");
        try {
          await client.query(ddl.rows[0].sql);
          await client.query(
            "COMMENT ON ROLE goody_verse_runtime IS 'Goody Verse development nsbxedrbzdqikjowbusp; feat/working-app'",
          );
          await client.query(
            "GRANT CONNECT ON DATABASE postgres TO goody_verse_runtime",
          );
          await client.query("COMMIT");
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }
      }
      const runtimeClient = new pg.Client({
        connectionString: runtime.toString(),
        ssl: {
          ca: readFileSync(
            resolve(workspace, ".local/tls/supabase-ca.crt"),
            "utf8",
          ),
          rejectUnauthorized: true,
        },
        connectionTimeoutMillis: 10000,
      });
      try {
        await runtimeClient.connect();
        const verification = await runtimeClient.query<{
          role: string;
          restricted: boolean;
        }>(
          "SELECT current_user AS role, NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS restricted FROM pg_roles WHERE rolname=current_user",
        );
        if (
          verification.rows[0]?.role !== "goody_verse_runtime" ||
          !verification.rows[0]?.restricted
        )
          throw new Error(
            "Development runtime privileges failed verification.",
          );
        console.log(
          "Approved development runtime role: task ownership, login, restricted privileges and verified TLS passed.",
        );
      } finally {
        await runtimeClient.end();
      }
    }
    console.log(
      "Approved development database: identity and verified TLS connection passed.",
    );
  } finally {
    await client.end();
  }
}

try {
  if (process.argv.includes("--setup-local")) await setupLocal();
  else if (process.argv.includes("--migrate-test")) await migrateLocal();
  else if (process.argv.includes("--test")) await verifyLocal();
  else await checkDevelopment(process.argv.includes("--setup-development"));
} catch (error) {
  // No connection URI, password, provider response or raw SQL error is printed.
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code.replace(/[^A-Z0-9_]/gi, "").slice(0, 40)
      : "SETUP_CHECK_FAILED";
  console.error(
    `Database operation failed (${code}); private artifacts preserved. Review configuration and ownership before retrying.`,
  );
  process.exitCode = 1;
}
