import { randomBytes, randomUUID } from "node:crypto";
import { TOTP, Secret } from "otpauth";
import { describe, expect, it } from "vitest";
import {
  createAuth,
  createFirstDevelopmentAdministrator,
  sessionCookieName,
} from "../../src/server/auth/auth";
import {
  readPasswordSession,
  assertTransactionAdmin,
} from "../../src/server/auth/admin-session";
import { hashPassword, verifyPassword } from "../../src/server/auth/password";
import { adminActions } from "../../src/server/auth/permissions";
import {
  startAdminEnrollment,
  confirmAdminEnrollment,
  verifyAdminFactor,
  consumeAdminRecoveryCode,
  expireAdminSession,
} from "../../src/server/auth/two-factor";
import { parseAuthConfiguration } from "../../src/server/config/env-schema";
import {
  reserveRateLimit,
  creditSuccessfulAttempt,
} from "../../src/server/security/rate-limit";
import { database } from "./setup";

const configuration = parseAuthConfiguration({
  BETTER_AUTH_URL: "https://127.0.0.1:3000",
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64"),
  ADMIN_2FA_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  RECOVERY_CODE_PEPPER: randomBytes(32).toString("base64"),
  RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
});
const provider = createAuth(database, configuration);
const factorServices = { database, configuration };
const baseURL = configuration.BETTER_AUTH_URL;
function token(secret: string, now = Date.now()) {
  return new TOTP({
    secret: Secret.fromBase32(secret),
    digits: 6,
    period: 30,
  }).generate({ timestamp: now });
}

async function identity(
  role: "admin" | "staff" | "customer" = "admin",
  status: "active" | "blocked" = "active",
) {
  const password = randomBytes(24).toString("base64url");
  const user = await database.user.create({
    data: {
      name: "Integration auth fixture",
      email: `${randomUUID()}@test.invalid`,
      role,
      status,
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
  return { user, password };
}
async function signIn(email: string, password: string, origin = baseURL) {
  return provider.handler(
    new Request(`${baseURL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ email, password, rememberMe: false }),
    }),
  );
}
async function passwordSession() {
  const fixture = await identity();
  const response = await signIn(fixture.user.email!, fixture.password);
  expect(response.status, "Valid test credential response").toBe(200);
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const requestHeaders = new Headers({ cookie });
  const session = await readPasswordSession(requestHeaders, {
    database,
    auth: provider,
  });
  expect(!!session).toBe(true);
  return { ...fixture, response, requestHeaders, session: session! };
}
async function enrolled() {
  const fixture = await passwordSession();
  const enrollment = await startAdminEnrollment(
    fixture.session.id,
    factorServices,
  );
  const result = await confirmAdminEnrollment(
    fixture.session.id,
    { code: token(enrollment.secret) },
    factorServices,
  );
  return { ...fixture, enrollment, result };
}

describe("database-backed admin credentials and assurance", () => {
  it("creates the first credential, immutable setup event and audit atomically and denies a second bootstrap", async () => {
    const email = `${randomUUID()}@test.invalid`;
    const password = randomBytes(24).toString("base64url");
    const rollback = new Error("Intentional fixture transaction rollback");
    const originalCount = await database.user.count({
      where: { role: "admin" },
    });
    await expect(
      database.$transaction(async (tx) => {
        // Retained test-only admins are hidden inside this rolled-back transaction.
        // Never change a real account or persist these temporary role changes.
        const retained = await tx.user.findMany({
          where: { role: "admin" },
          select: { email: true },
        });
        if (retained.some((value) => !value.email?.endsWith("@test.invalid")))
          throw new Error("Nonfixture account in isolated test database");
        await tx.user.updateMany({
          where: { role: "admin" },
          data: { role: "customer" },
        });
        const id = await createFirstDevelopmentAdministrator(tx, {
          name: "Bootstrap integration fixture",
          email,
          password,
        });
        const user = await tx.user.findUniqueOrThrow({
          where: { id },
          include: { accounts: true },
        });
        expect(user.role).toBe("admin");
        expect(user.twoFactorEnabled).toBe(false);
        expect(user.accounts.length).toBe(1);
        expect(
          await verifyPassword({ hash: user.accounts[0].password!, password }),
        ).toBe(true);
        expect(
          await tx.bootstrapEvent.count({
            where: { key: "first-development-admin", userId: id },
          }),
        ).toBe(1);
        expect(
          await tx.auditLog.count({
            where: { actorId: id, action: "auth.bootstrap" },
          }),
        ).toBe(1);
        await expect(
          createFirstDevelopmentAdministrator(tx, {
            name: "Second fixture",
            email: `${randomUUID()}@test.invalid`,
            password,
          }),
        ).rejects.toThrow("Bootstrap already completed.");
        throw rollback;
      }),
    ).rejects.toBe(rollback);
    expect(await database.user.count({ where: { role: "admin" } })).toBe(
      originalCount,
    );
    expect(await database.user.count({ where: { email } })).toBe(0);
    expect(
      await database.bootstrapEvent.count({
        where: { key: "first-development-admin" },
      }),
    ).toBe(0);
  });
  it("rechecks every exact merchant action against current database identity and assurance", async () => {
    const fixture = await enrolled();
    for (const action of adminActions) {
      await database.$transaction((tx) =>
        assertTransactionAdmin(tx, fixture.session.id, action),
      );
    }
    for (const role of ["staff", "customer"] as const) {
      await database.user.update({
        where: { id: fixture.user.id },
        data: { role },
      });
      for (const action of adminActions) {
        await expect(
          database.$transaction((tx) =>
            assertTransactionAdmin(tx, fixture.session.id, action),
          ),
        ).rejects.toThrow();
      }
    }
    await database.user.update({
      where: { id: fixture.user.id },
      data: { role: "admin", status: "blocked" },
    });
    for (const action of adminActions) {
      await expect(
        database.$transaction((tx) =>
          assertTransactionAdmin(tx, fixture.session.id, action),
        ),
      ).rejects.toThrow();
    }
  });
  it("uses secure httpOnly host-only cookies and grants no password-only admin access", async () => {
    const fixture = await passwordSession();
    const cookie =
      fixture.response.headers
        .getSetCookie()
        .find((value) => value.startsWith(`${sessionCookieName}=`)) ?? "";
    expect(cookie.includes("HttpOnly")).toBe(true);
    expect(cookie.includes("Secure")).toBe(true);
    expect(cookie.toLowerCase().includes("samesite=lax")).toBe(true);
    expect(cookie.toLowerCase().includes("domain=")).toBe(false);
    await expect(
      database.$transaction((tx) =>
        assertTransactionAdmin(tx, fixture.session.id, "catalog.read"),
      ),
    ).rejects.toThrow();
  });
  it("rejects wrong credentials, unknown emails, cross-origin login and public signup", async () => {
    const fixture = await identity();
    const wrong = await signIn(
      fixture.user.email!,
      randomBytes(24).toString("hex"),
    );
    const unknown = await signIn(
      `${randomUUID()}@test.invalid`,
      fixture.password,
    );
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    const wrongBody = (await wrong.json()) as { code: string };
    const unknownBody = (await unknown.json()) as { code: string };
    expect(wrongBody.code === unknownBody.code).toBe(true);
    expect(
      (
        await signIn(
          fixture.user.email!,
          fixture.password,
          "https://untrusted.invalid",
        )
      ).status === 200,
    ).toBe(false);
    const signup = await provider.handler(
      new Request(`${baseURL}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: baseURL },
        body: JSON.stringify({
          name: "Invalid public admin",
          email: `${randomUUID()}@test.invalid`,
          password: fixture.password,
          role: "admin",
        }),
      }),
    );
    expect(signup.status === 200).toBe(false);
  });
  it.each([
    ["staff", "active"],
    ["customer", "active"],
    ["admin", "blocked"],
  ] as const)(
    "does not issue a usable admin session to %s/%s",
    async (role, status) => {
      const fixture = await identity(role, status);
      const response = await signIn(fixture.user.email!, fixture.password);
      expect(response.status === 200).toBe(false);
    },
  );
  it("binds enrollment to the initiating session and stores only encrypted factor/hash recovery values", async () => {
    const fixture = await passwordSession();
    const pending = await startAdminEnrollment(
      fixture.session.id,
      factorServices,
    );
    const otherResponse = await signIn(fixture.user.email!, fixture.password);
    const otherHeaders = new Headers({
      cookie: otherResponse.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; "),
    });
    const other = await readPasswordSession(otherHeaders, {
      database,
      auth: provider,
    });
    await expect(
      startAdminEnrollment(other!.id, factorServices),
    ).rejects.toThrow();
    await expect(
      confirmAdminEnrollment(
        other!.id,
        { code: token(pending.secret) },
        factorServices,
      ),
    ).rejects.toThrow();
    const result = await confirmAdminEnrollment(
      fixture.session.id,
      { code: token(pending.secret) },
      factorServices,
    );
    expect(result.recoveryCodes.length).toBe(10);
    const factor = await database.adminTwoFactor.findUniqueOrThrow({
      where: { userId: fixture.user.id },
    });
    expect(factor.encryptedSecret.includes(pending.secret)).toBe(false);
    const saved = await database.recoveryCode.findMany({
      where: { userId: fixture.user.id },
    });
    expect(saved.length).toBe(10);
    expect(saved.every((value) => /^[a-f0-9]{64}$/.test(value.codeHash))).toBe(
      true,
    );
    expect(
      saved.some((value) => result.recoveryCodes.includes(value.codeHash)),
    ).toBe(false);
    await database.$transaction((tx) =>
      assertTransactionAdmin(tx, fixture.session.id, "catalog.read"),
    );
  });
  it("rejects replayed TOTP and allows only one concurrent use of a later counter", async () => {
    const fixture = await enrolled();
    const factor = await database.adminTwoFactor.findUniqueOrThrow({
      where: { userId: fixture.user.id },
    });
    const previousTime = factor.lastCounter! * 30_000;
    await expect(
      verifyAdminFactor(
        fixture.session.id,
        { code: token(fixture.enrollment.secret, previousTime) },
        factorServices,
        previousTime,
      ),
    ).rejects.toThrow();
    const nextTime = previousTime + 30_000;
    const outcomes = await Promise.allSettled([
      verifyAdminFactor(
        fixture.session.id,
        { code: token(fixture.enrollment.secret, nextTime) },
        factorServices,
        nextTime,
      ),
      verifyAdminFactor(
        fixture.session.id,
        { code: token(fixture.enrollment.secret, nextTime) },
        factorServices,
        nextTime,
      ),
    ]);
    expect(
      outcomes.filter((value) => value.status === "fulfilled").length,
    ).toBe(1);
  });
  it("consumes a recovery code exactly once and revokes access on security change/logout", async () => {
    const fixture = await enrolled();
    const code = fixture.result.recoveryCodes[0];
    const outcomes = await Promise.allSettled([
      consumeAdminRecoveryCode(fixture.session.id, { code }, factorServices),
      consumeAdminRecoveryCode(fixture.session.id, { code }, factorServices),
    ]);
    expect(
      outcomes.filter((value) => value.status === "fulfilled").length,
    ).toBe(1);
    await database.$transaction((tx) =>
      assertTransactionAdmin(tx, fixture.session.id, "audit.read"),
    );
    await database.user.update({
      where: { id: fixture.user.id },
      data: { securityVersion: { increment: 1 } },
    });
    await expect(
      database.$transaction((tx) =>
        assertTransactionAdmin(tx, fixture.session.id, "catalog.read"),
      ),
    ).rejects.toThrow();
    await expireAdminSession(fixture.session.id, factorServices);
    expect(
      (await readPasswordSession(fixture.requestHeaders, {
        database,
        auth: provider,
      })) === null,
    ).toBe(true);
    expect(
      !!(await database.session.findUnique({
        where: { id: fixture.session.id },
      })),
    ).toBe(true);
  });
  it("invalidates a signed session immediately when its user is blocked", async () => {
    const fixture = await passwordSession();
    await database.user.update({
      where: { id: fixture.user.id },
      data: { status: "blocked" },
    });
    expect(
      (await readPasswordSession(fixture.requestHeaders, {
        database,
        auth: provider,
      })) === null,
    ).toBe(true);
  });
});

describe("shared pseudonymous database rate limits", () => {
  it("admits at most five concurrent attempts and stores no raw identifier", async () => {
    const identifier = `fixture-${randomUUID()}@test.invalid`;
    const pepper = randomBytes(32);
    const bucket = {
      scope: "integration-login",
      identifier,
      limit: 5,
      windowMs: 900_000,
    };
    const outcomes = await Promise.allSettled(
      Array.from({ length: 8 }, () =>
        reserveRateLimit(database, bucket, pepper),
      ),
    );
    expect(
      outcomes.filter((value) => value.status === "fulfilled").length,
    ).toBe(5);
    const success = outcomes.find((value) => value.status === "fulfilled");
    if (!success || success.status !== "fulfilled")
      throw new Error("No rate reservation");
    expect(success.value.includes(identifier)).toBe(false);
  });
  it("credits successful requests and resets only expired windows", async () => {
    const pepper = randomBytes(32);
    const now = Date.now();
    const bucket = {
      scope: "integration-window",
      identifier: randomUUID(),
      limit: 1,
      windowMs: 1000,
    };
    const key = await reserveRateLimit(database, bucket, pepper, now);
    await creditSuccessfulAttempt(database, [key]);
    await reserveRateLimit(database, bucket, pepper, now);
    await expect(
      reserveRateLimit(database, bucket, pepper, now),
    ).rejects.toThrow();
    await reserveRateLimit(database, bucket, pepper, now + 1001);
    expect(
      (await database.rateLimit.findUniqueOrThrow({ where: { key } })).count,
    ).toBe(1);
  });
});
