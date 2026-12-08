import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { randomBytes, randomUUID } from "node:crypto";
import { Secret } from "otpauth";
import { encryptSecret } from "../../src/server/security/crypto";
import pg from "pg";
import { afterAll } from "vitest";
import { getTestDatabase } from "../../src/server/db/test-client";

if (existsSync(".env.local")) loadEnvFile(".env.local");
if (process.env.NODE_ENV !== "test" || process.env.APP_ENV !== "local") {
  throw new Error(
    "Integration tests require an explicit local/test environment.",
  );
}
process.env.TEST_STORAGE_MODE = "fake";
const direct = new URL(process.env.TEST_DIRECT_URL ?? "");
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(direct.hostname) ||
  direct.pathname !== "/goody_verse_catalog_test" ||
  decodeURIComponent(direct.username) !== "goody_verse_test_setup"
) {
  throw new Error("Integration tests refuse shared/development databases.");
}
if (process.env.CI !== "true") {
  const marker = JSON.parse(
    readFileSync(".local/test-postgres/owner.json", "utf8"),
  ) as Record<string, unknown>;
  if (
    marker.workspace !== resolve(process.cwd()) ||
    marker.project !== "nsbxedrbzdqikjowbusp" ||
    direct.port !== "55433"
  ) {
    throw new Error("Integration database task ownership was not verified.");
  }
}
export const database = getTestDatabase();
export const migrationConnection = new pg.Client({
  connectionString: direct.toString(),
  connectionTimeoutMillis: 5000,
});
await migrationConnection.connect();
afterAll(async () => {
  await database.$disconnect();
  await migrationConnection.end();
});

export async function createFixture() {
  const run = randomUUID();
  const actor = await database.user.create({
    data: {
      name: `Integration fixture ${run}`,
      email: `${run}@test.invalid`,
      role: "admin",
    },
  });
  const product = await database.product.create({
    data: {
      title: `Integration fixture ${run}`,
      type: "book",
      createdById: actor.id,
      updatedById: actor.id,
    },
  });
  const variant = await database.variant.create({
    data: { productId: product.id, sku: `TEST-${run}`, pricePoisha: 12345 },
  });
  return { actor, product, variant, run };
}

/** Domain fixtures only; real password/factor HTTP enrollment is covered by auth tests. */
export async function createAssuredFixture() {
  const fixture = await createFixture();
  const expiresAt = new Date(Date.now() + 3_600_000);
  await database.user.update({
    where: { id: fixture.actor.id },
    data: { twoFactorEnabled: true },
  });
  await database.adminTwoFactor.create({
    data: {
      userId: fixture.actor.id,
      verifiedAt: new Date(),
      enrollmentExpiresAt: expiresAt,
      encryptedSecret: encryptSecret(
        new Secret({ size: 20 }).base32,
        randomBytes(32),
        "admin-totp:" + fixture.actor.id,
      ),
    },
  });
  const session = await database.session.create({
    data: {
      userId: fixture.actor.id,
      token: randomBytes(32).toString("base64url"),
      expiresAt,
    },
  });
  await database.adminSessionAssurance.create({
    data: {
      userId: fixture.actor.id,
      sessionId: session.id,
      securityVersion: 0,
      verifiedAt: new Date(),
      expiresAt,
    },
  });
  return { ...fixture, session };
}
