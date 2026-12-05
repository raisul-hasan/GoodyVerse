import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  lstatSync,
} from "node:fs";
import { resolve } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { z } from "zod";
import {
  parseCustomerConfiguration,
  parseDatabaseUrl,
} from "../src/server/config/env-schema";

const path = resolve(".env.local");
if (!existsSync(path) || lstatSync(path).isSymbolicLink())
  throw new Error("Use the existing owned local configuration.");
const injected = { ...process.env };
loadEnvFile(path);
Object.assign(process.env, injected);
if (process.env.APP_ENV !== "local")
  throw new Error("Customer setup requires the approved development preview.");
parseDatabaseUrl(process.env.DATABASE_URL);
const keys: Record<string, string> = {};
for (const name of ["CUSTOMER_AUTH_SECRET", "AUTH_EMAIL_PREVIEW_KEY"])
  keys[name] = process.env[name] || randomBytes(32).toString("base64");
const configuration = parseCustomerConfiguration({
  ...process.env,
  ...keys,
  // The approved TLS wrapper supplies the runtime origin; preserve stored scaffold URL fields.
  BETTER_AUTH_URL: "https://127.0.0.1:3000",
  CUSTOMER_AUTH_ENABLED: "true",
  AUTH_EMAIL_MODE: "preview",
});
let text = readFileSync(path, "utf8");
for (const [name, value] of Object.entries({
  ...keys,
  CUSTOMER_AUTH_ENABLED: "true",
  AUTH_EMAIL_MODE: "preview",
})) {
  const line = new RegExp(`^${name}=.*$`, "m");
  text = line.test(text)
    ? text.replace(line, `${name}=${value}`)
    : text + `\n${name}=${value}\n`;
}
const directory = resolve(".local/auth-mail/development");
for (const part of [
  ".local",
  ".local/auth-mail",
  ".local/auth-mail/development",
]) {
  const target = resolve(part);
  if (
    existsSync(target) &&
    (lstatSync(target).isSymbolicLink() || !lstatSync(target).isDirectory())
  )
    throw new Error("Email preview directory is unverified.");
  mkdirSync(target, { recursive: true, mode: 0o700 });
}
const markerPath = resolve(directory, "owner.json");
const expected = {
  workspace: resolve("."),
  project: "nsbxedrbzdqikjowbusp",
  origin: new URL(configuration.BETTER_AUTH_URL).origin,
};
if (existsSync(markerPath)) {
  if (lstatSync(markerPath).isSymbolicLink())
    throw new Error("Email preview ownership is unverified.");
  const marker = JSON.parse(readFileSync(markerPath, "utf8")) as Record<
    string,
    unknown
  >;
  if (
    marker.workspace !== expected.workspace ||
    marker.project !== expected.project ||
    marker.origin !== expected.origin ||
    !z.uuid().safeParse(marker.runId).success
  )
    throw new Error("Email preview ownership is unverified.");
} else
  writeFileSync(
    markerPath,
    JSON.stringify({ ...expected, runId: randomUUID() }),
    { flag: "wx", mode: 0o600 },
  );
writeFileSync(path, text, { mode: 0o600 });
console.log(
  "Local customer auth and encrypted preview mail configured. Existing credentials preserved; no messages sent.",
);
