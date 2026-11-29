import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { resolve } from "node:path";
import { TOTP, Secret } from "otpauth";
import type { Page } from "@playwright/test";
import { getTestDatabase } from "../../src/server/db/test-client";
import { hashPassword } from "../../src/server/auth/password";
import { parseAuthConfiguration } from "../../src/server/config/env-schema";

let client: ReturnType<typeof getTestDatabase> | undefined;
export function browserTestDatabase() {
  if (!client) {
    const injected = { ...process.env };
    if (existsSync(".env.local")) loadEnvFile(".env.local");
    Object.assign(process.env, injected);
    if (process.env.APP_ENV !== "local")
      throw new Error("Browser fixtures require the local test environment.");
    // This isolated fixture worker is separate from the built Next server.
    Object.assign(process.env, { NODE_ENV: "test", TEST_STORAGE_MODE: "fake" });
    client = getTestDatabase();
  }
  return client;
}
export function browserTestConfiguration() {
  const artifact = JSON.parse(
    readFileSync(".local/test-auth.json", "utf8"),
  ) as { workspace: string; project: string; keys: Record<string, string> };
  if (
    artifact.workspace !== resolve(".") ||
    artifact.project !== "nsbxedrbzdqikjowbusp"
  )
    throw new Error("Unverified browser fixture secrets.");
  return parseAuthConfiguration({
    ...artifact.keys,
    BETTER_AUTH_URL: "https://127.0.0.1:3100",
  });
}
export async function createBrowserAdministrator() {
  const id = randomUUID();
  const email = `${id}@test.invalid`;
  const password = randomBytes(24).toString("base64url");
  const database = browserTestDatabase();
  const user = await database.user.create({
    data: {
      name: `Browser fixture ${id}`,
      email,
      role: "admin",
      status: "active",
    },
  });
  await database.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: await hashPassword(password),
    },
  });
  return { id: user.id, email, password };
}
export function browserTotp(secret: string) {
  return new TOTP({
    secret: Secret.fromBase32(secret),
    digits: 6,
    period: 30,
  }).generate();
}
export async function passwordSignInThroughApi(
  page: Page,
  account: Awaited<ReturnType<typeof createBrowserAdministrator>>,
) {
  const response = await page.request.post("/api/auth/sign-in/email", {
    headers: { origin: "https://127.0.0.1:3100" },
    data: { email: account.email, password: account.password },
  });
  if (response.status() !== 200)
    throw new Error("Fixture password step failed.");
  return response;
}
export async function enrollThroughApi(page: Page) {
  const headers = { origin: "https://127.0.0.1:3100" };
  const start = await page.request.post("/api/admin-auth/enroll", {
    headers,
    data: {},
  });
  if (start.status() !== 200)
    throw new Error("Fixture enrollment step failed.");
  const pending = (await start.json()) as { secret?: string };
  if (!pending.secret) throw new Error("Fixture enrollment omitted its key.");
  const code = browserTotp(pending.secret);
  const confirmation = await page.request.post("/api/admin-auth/confirm", {
    headers,
    data: { code },
  });
  if (confirmation.status() !== 200)
    throw new Error("Fixture confirmation failed.");
  const verified = (await confirmation.json()) as { recoveryCodes?: string[] };
  if (!verified.recoveryCodes || verified.recoveryCodes.length !== 10)
    throw new Error("Fixture recovery codes missing.");
  return {
    secret: pending.secret,
    code,
    recoveryCodes: verified.recoveryCodes,
  };
}
