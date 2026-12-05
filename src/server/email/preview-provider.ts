import "server-only";
import { mkdir, readFile, readdir, writeFile, lstat } from "node:fs/promises";
import { resolve, join } from "node:path";
import { z } from "zod";
import { encryptSecret, decryptSecret } from "../security/crypto";
import type { CustomerConfiguration } from "../config/env-schema";
import { authMailSchema, type AuthMail, type EmailProvider } from "./types";

const ownershipSchema = z.strictObject({
  workspace: z.string(),
  project: z.literal("nsbxedrbzdqikjowbusp"),
  runId: z.uuid(),
  origin: z.url(),
});
export type MailOwnership = z.infer<typeof ownershipSchema>;
// Private inbox data belongs to the checked local runtime, never the packaged server.
// This opts only these data paths out of bundler file collection; runtime guards remain mandatory.
function mailPath(...parts: string[]) {
  return resolve(
    /* turbopackIgnore: true */ process.cwd(),
    ".local",
    "auth-mail",
    ...parts,
  );
}
export async function previewOwnership(
  configuration: CustomerConfiguration,
): Promise<MailOwnership> {
  if (
    configuration.APP_ENV !== "local" ||
    configuration.AUTH_EMAIL_MODE !== "preview" ||
    configuration.CUSTOMER_AUTH_ENABLED !== "true"
  )
    throw new Error("Email preview is unavailable.");
  const origin = new URL(configuration.BETTER_AUTH_URL);
  if (
    origin.protocol !== "https:" ||
    !["localhost", "127.0.0.1"].includes(origin.hostname) ||
    !["3000", "3100"].includes(origin.port)
  )
    throw new Error("Email preview is unavailable.");
  const mode = origin.port === "3100" ? "test" : "development";
  for (const part of [
    resolve(/* turbopackIgnore: true */ process.cwd(), ".local"),
    mailPath(),
    mailPath(mode),
  ]) {
    const stat = await lstat(part);
    if (stat.isSymbolicLink() || !stat.isDirectory())
      throw new Error("Email preview ownership is unverified.");
  }
  const markerPath = mailPath(mode, "owner.json");
  if ((await lstat(markerPath)).isSymbolicLink())
    throw new Error("Email preview ownership is unverified.");
  const marker = ownershipSchema.parse(
    JSON.parse(await readFile(markerPath, "utf8")),
  );
  if (marker.workspace !== process.cwd() || marker.origin !== origin.origin)
    throw new Error("Email preview ownership is unverified.");
  return marker;
}
function target(marker: MailOwnership) {
  return mailPath(
    new URL(marker.origin).port === "3100" ? "test" : "development",
    marker.runId,
  );
}
function validateMail(message: AuthMail, marker: MailOwnership) {
  const parsed = authMailSchema.parse(message);
  const url = new URL(parsed.link);
  if (
    url.origin !== marker.origin ||
    url.pathname !==
      (parsed.purpose === "verify"
        ? "/sign-in/verify-email"
        : "/sign-in/reset-password") ||
    url.search ||
    !/^#[A-Za-z0-9_-]{43}$/.test(url.hash)
  )
    throw new Error("Invalid preview message.");
  return parsed;
}
export class PreviewEmailProvider implements EmailProvider {
  constructor(private configuration: CustomerConfiguration) {}
  async send(message: AuthMail) {
    const marker = await previewOwnership(this.configuration);
    const parsed = validateMail(message, marker);
    const directory = target(marker);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    if ((await lstat(directory)).isSymbolicLink())
      throw new Error("Email preview ownership is unverified.");
    const encrypted = encryptSecret(
      JSON.stringify(parsed),
      Buffer.from(this.configuration.AUTH_EMAIL_PREVIEW_KEY, "base64"),
      `customer-mail:${marker.runId}:${parsed.id}`,
    );
    await writeFile(
      join(directory, parsed.id + ".json"),
      JSON.stringify({ version: 1, encrypted }),
      { flag: "wx", mode: 0o600 },
    );
  }
}
export async function readPreviewMessages(
  configuration: CustomerConfiguration,
): Promise<AuthMail[]> {
  const marker = await previewOwnership(configuration);
  const directory = target(marker);
  let names: string[];
  try {
    const directoryStat = await lstat(directory);
    if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory())
      throw new Error("Email preview ownership is unverified.");
    names = await readdir(directory);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    )
      return [];
    throw new Error("Email preview could not be read.");
  }
  const files = await Promise.all(
    names
      .filter((name) => /^[a-f0-9-]{36}\.json$/.test(name))
      .map(async (name) => ({
        name,
        stat: await lstat(join(directory, name)),
      })),
  );
  const messages: AuthMail[] = [];
  for (const { name, stat } of files
    .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)
    .slice(0, 50)) {
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16_384)
      throw new Error("Invalid preview envelope.");
    const envelope = z
      .strictObject({
        version: z.literal(1),
        encrypted: z.string().max(16_000),
      })
      .parse(JSON.parse(await readFile(join(directory, name), "utf8")));
    const message = authMailSchema.parse(
      JSON.parse(
        decryptSecret(
          envelope.encrypted,
          Buffer.from(configuration.AUTH_EMAIL_PREVIEW_KEY, "base64"),
          `customer-mail:${marker.runId}:${name.slice(0, -5)}`,
        ),
      ),
    );
    if (message.id !== name.slice(0, -5))
      throw new Error("Invalid preview envelope.");
    messages.push(validateMail(message, marker));
  }
  return messages.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
