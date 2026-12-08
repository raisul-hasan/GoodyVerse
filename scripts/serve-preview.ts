import { spawn, spawnSync } from "node:child_process";
import {
  createHmac,
  randomUUID,
  X509Certificate,
  createPrivateKey,
  createPublicKey,
  randomBytes,
} from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:https";
import {
  request as proxyRequest,
  type IncomingMessage,
  type IncomingHttpHeaders,
} from "node:http";
import { loadEnvFile } from "node:process";
import { resolve } from "node:path";

const injected = { ...process.env };
if (existsSync(".env.local")) loadEnvFile(".env.local");
Object.assign(process.env, injected);
const dev = process.argv.includes("--dev");
const portIndex = process.argv.indexOf("--port");
const port = Number(
  portIndex < 0 ? (dev ? 3000 : 3100) : process.argv[portIndex + 1],
);
if (![3000, 3100].includes(port) || process.env.APP_ENV !== "local")
  throw new Error("Only the approved loopback preview ports are allowed.");
const origin = `https://127.0.0.1:${port}`;
const backendPort = port + 1;
if (process.env.TEST_STORAGE_MODE === "fake") {
  if (dev || port !== 3100)
    throw new Error(
      "Isolated browser fixtures are allowed only on the built test preview.",
    );
  const path = ".local/test-auth.json";
  const expected = { project: "nsbxedrbzdqikjowbusp", workspace: resolve(".") };
  {
    if (existsSync(path)) {
      const previous = JSON.parse(readFileSync(path, "utf8")) as {
        project: string;
        workspace: string;
      };
      if (
        previous.project !== expected.project ||
        previous.workspace !== expected.workspace
      )
        throw new Error("Unverified prior browser secret artifact.");
    }
    mkdirSync(".local/test-auth-runs", { recursive: true });
    const keys = Object.fromEntries(
      [
        "BETTER_AUTH_SECRET",
        "ADMIN_2FA_ENCRYPTION_KEY",
        "RECOVERY_CODE_PEPPER",
        "RATE_LIMIT_PEPPER",
        "CUSTOMER_AUTH_SECRET",
        "AUTH_EMAIL_PREVIEW_KEY",
        "HOST_REQUEST_GUARD_KEY",
      ].map((name) => [name, randomBytes(32).toString("base64")]),
    );
    const contents = JSON.stringify({ ...expected, keys });
    writeFileSync(`.local/test-auth-runs/${randomUUID()}.json`, contents, {
      flag: "wx",
      mode: 0o600,
    });
    writeFileSync(path, contents, { mode: 0o600 });
  }
  const artifact = JSON.parse(readFileSync(path, "utf8")) as {
    project: string;
    workspace: string;
    keys: Record<string, string>;
  };
  if (
    artifact.project !== expected.project ||
    artifact.workspace !== expected.workspace ||
    !artifact.keys ||
    [
      "BETTER_AUTH_SECRET",
      "ADMIN_2FA_ENCRYPTION_KEY",
      "RECOVERY_CODE_PEPPER",
      "RATE_LIMIT_PEPPER",
      "CUSTOMER_AUTH_SECRET",
      "AUTH_EMAIL_PREVIEW_KEY",
      "HOST_REQUEST_GUARD_KEY",
    ].some(
      (name) => Buffer.from(artifact.keys[name] ?? "", "base64").length !== 32,
    )
  )
    throw new Error("Unverified isolated browser secret artifact.");
  for (const name of [
    "BETTER_AUTH_SECRET",
    "ADMIN_2FA_ENCRYPTION_KEY",
    "RECOVERY_CODE_PEPPER",
    "RATE_LIMIT_PEPPER",
    "CUSTOMER_AUTH_SECRET",
    "AUTH_EMAIL_PREVIEW_KEY",
    "HOST_REQUEST_GUARD_KEY",
  ])
    process.env[name] = artifact.keys[name];
  const mailDirectory = resolve(".local/auth-mail/test");
  mkdirSync(mailDirectory, { recursive: true, mode: 0o700 });
  const mailMarker = resolve(mailDirectory, "owner.json");
  if (existsSync(mailMarker)) {
    const prior = JSON.parse(readFileSync(mailMarker, "utf8")) as Record<
      string,
      unknown
    >;
    if (
      prior.workspace !== expected.workspace ||
      prior.project !== expected.project ||
      prior.origin !== origin
    )
      throw new Error("Unverified test mail ownership.");
  }
  const mailOwner = { ...expected, origin, runId: randomUUID() };
  writeFileSync(
    resolve(".local/test-auth-runs", `mail-${mailOwner.runId}.json`),
    JSON.stringify({ ...mailOwner, keys: artifact.keys }),
    { flag: "wx", mode: 0o600 },
  );
  writeFileSync(mailMarker, JSON.stringify(mailOwner), { mode: 0o600 });
  process.env.CUSTOMER_AUTH_ENABLED =
    process.env.LAUNCH_MODE === "catalog" ? "false" : "true";
  process.env.SHOPPING_ENABLED =
    process.env.LAUNCH_MODE === "catalog" ? "false" : "true";
  process.env.AUTH_EMAIL_MODE =
    process.env.LAUNCH_MODE === "catalog" ? "disabled" : "preview";
  if (process.env.LAUNCH_MODE === "catalog")
    process.env.CHECKOUT_ENABLED = "false";
  const prepared = spawnSync(
    process.execPath,
    [
      "--conditions=react-server",
      "--import",
      "tsx",
      "tests/helpers/media.ts",
      "--prepare-retained-fixtures",
    ],
    {
      env: { ...process.env, NODE_ENV: "test" },
      stdio: "inherit",
      windowsHide: true,
      timeout: 30_000,
    },
  );
  if (prepared.status !== 0)
    throw new Error("Retained local test media could not be verified.");
}
const certificate = readFileSync(".local/tls/localhost.crt");
const privateKey = readFileSync(".local/tls/localhost.key");
const identity = new X509Certificate(certificate);
if (
  !identity.checkIP("127.0.0.1") ||
  !identity.checkHost("localhost") ||
  Date.parse(identity.validFrom) > Date.now() ||
  Date.parse(identity.validTo) <= Date.now() ||
  !identity.verify(identity.publicKey) ||
  identity.publicKey.export({ type: "spki", format: "pem" }) !==
    createPublicKey(createPrivateKey(privateKey)).export({
      type: "spki",
      format: "pem",
    })
)
  throw new Error("Local certificate identity/key validation failed.");
const pepper = Buffer.from(process.env.RATE_LIMIT_PEPPER ?? "", "base64");
if (pepper.byteLength !== 32)
  throw new Error("The private local proxy configuration is missing.");

function forwardedHeaders(incoming: IncomingMessage): IncomingHttpHeaders {
  const headers = { ...incoming.headers };
  for (const name of Object.keys(headers))
    if (
      name === "forwarded" ||
      name.startsWith("x-forwarded-") ||
      name.startsWith("x-goody-verse-client-")
    )
      delete headers[name];
  const address = (incoming.socket.remoteAddress ?? "").replace(/^::ffff:/, "");
  const time = String(Date.now());
  const nonce = randomUUID();
  headers.host = `127.0.0.1:${port}`;
  headers["x-forwarded-host"] = headers.host;
  headers["x-forwarded-proto"] = "https";
  headers["x-forwarded-port"] = String(port);
  headers["x-goody-verse-client-ip"] = address;
  headers["x-goody-verse-client-time"] = time;
  headers["x-goody-verse-client-nonce"] = nonce;
  headers["x-goody-verse-client-proof"] = createHmac("sha256", pepper)
    .update(`proxy-ip:v1:${address}:${time}:${nonce}`)
    .digest("hex");
  return headers;
}
function allowed(incoming: IncomingMessage) {
  return (
    incoming.headers.host === `127.0.0.1:${port}` &&
    !!incoming.url?.startsWith("/") &&
    !incoming.url.startsWith("//")
  );
}

const server = createServer(
  { cert: certificate, key: privateKey, minVersion: "TLSv1.2" },
  (incoming, outgoing) => {
    if (!allowed(incoming)) {
      outgoing.writeHead(400);
      outgoing.end("Invalid preview request");
      return;
    }
    const upstream = proxyRequest(
      {
        hostname: "127.0.0.1",
        port: backendPort,
        method: incoming.method,
        path: incoming.url,
        headers: forwardedHeaders(incoming),
      },
      (response) => {
        outgoing.writeHead(response.statusCode ?? 502, response.headers);
        response.pipe(outgoing);
      },
    );
    upstream.on("error", () => {
      if (!outgoing.headersSent)
        outgoing.writeHead(503, {
          "content-type": "text/plain",
          "cache-control": "no-store",
        });
      outgoing.end("The local preview is starting. Please try again.");
    });
    incoming.on("aborted", () => upstream.destroy());
    incoming.pipe(upstream);
  },
);
server.on("upgrade", (incoming, socket, head) => {
  if (!dev || !allowed(incoming) || !incoming.url?.startsWith("/_next/")) {
    socket.destroy();
    return;
  }
  const upstream = proxyRequest({
    hostname: "127.0.0.1",
    port: backendPort,
    method: "GET",
    path: incoming.url,
    headers: forwardedHeaders(incoming),
  });
  upstream.on("upgrade", (response, peer, received) => {
    const lines = Object.entries(response.headers).flatMap(([name, value]) =>
      value === undefined
        ? []
        : Array.isArray(value)
          ? value.map((item) => `${name}: ${item}`)
          : [`${name}: ${value}`],
    );
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\n${lines.join("\r\n")}\r\n\r\n`,
    );
    if (received.length) socket.write(received);
    if (head.length) peer.write(head);
    socket.on("error", () => peer.destroy());
    peer.on("error", () => socket.destroy());
    socket.pipe(peer).pipe(socket);
  });
  upstream.on("error", () => socket.destroy());
  upstream.end();
});

const environment: NodeJS.ProcessEnv = {
  ...process.env,
  APP_ENV: "local",
  APP_BUILD_TARGET: dev
    ? "preview"
    : process.env.APP_BUILD_TARGET === "catalog-check"
      ? "catalog-check"
      : "check",
  BETTER_AUTH_URL: origin,
  NEXT_PUBLIC_BASE_URL: origin,
  NEXT_TELEMETRY_DISABLED: "1",
  NODE_ENV: dev ? "development" : "production",
};
const child = spawn(
  process.execPath,
  [
    resolve("node_modules/next/dist/bin/next"),
    dev ? "dev" : "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(backendPort),
  ],
  { env: environment, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
);
const hidden = Object.entries(environment)
  .filter(
    ([name, value]) =>
      value &&
      /SECRET|PASSWORD|PEPPER|ENCRYPTION|DATABASE_URL|DIRECT_URL|BOOTSTRAP_ADMIN_/i.test(
        name,
      ),
  )
  .flatMap(([, value]) => {
    const values = [value!];
    try {
      const password = decodeURIComponent(new URL(value!).password);
      if (password) values.push(password);
    } catch {
      /* Plain configuration secret. */
    }
    return values;
  });
function safeLogs() {
  let buffer = "";
  return (chunk: Buffer) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    if (buffer.length > 64000) buffer = "[oversized server diagnostic omitted]";
    for (let line of lines) {
      for (const value of hidden)
        if (value) line = line.split(value).join("[private]");
      line = line
        .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[private database]")
        .replace(/\$argon2id\$[^\s"']+/g, "[private password hash]")
        .replace(
          /data:image\/[a-z]+;base64,[a-zA-Z0-9+/=]+/g,
          "[private image]",
        );
      // Playwright ignores web-server stdout by default. Preserve only the fixed,
      // privacy-safe shopping/CMS failure categories on stderr for diagnosis.
      if (
        /^Shopping unavailable \((?:setup|request); (?:P1001|P1002|P1008|P1017|P2024|P2028|unexpected)\)\.$/.test(
          line,
        ) ||
        /^CMS readback unavailable \((?:P1001|P1002|P1008|P1017|P2024|P2028|P2034|unexpected)\)\.$/.test(
          line,
        ) ||
        /^Shopping transaction phase \((?:before-start|after-start|unknown)\)\.$/.test(
          line,
        )
      )
        process.stderr.write(`${line}\n`);
      else process.stdout.write(`${line}\n`);
    }
  };
}
child.stdout.on("data", safeLogs());
child.stderr.on("data", safeLogs());
let closing = false;
function close() {
  if (closing) return;
  closing = true;
  server.close();
  child.kill("SIGTERM");
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
child.on("error", () => {
  console.error("The local app process could not start.");
  close();
  process.exitCode = 1;
});
child.on("exit", (code) => {
  server.close();
  if (!closing) process.exitCode = code ?? 1;
});
server.on("error", () => {
  console.error("The secure preview port is unavailable.");
  close();
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () =>
  console.log(`Secure local preview: ${origin}`),
);
