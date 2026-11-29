import "server-only";
import { Secret, TOTP } from "otpauth";
import { brand } from "../../config/brand";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { getAuthConfiguration } from "../config/env";
import type { AuthConfiguration } from "../config/env-schema";
import { decryptSecret, encryptSecret } from "../security/crypto";
import { appendAudit } from "../audit/service";
import { generateRecoveryCodes, recoveryCodeDigest } from "./recovery-codes";
import { recoveryInputSchema, totpInputSchema } from "./schemas";

const period = 30;
function authenticator(secret: string, label: string) {
  return new TOTP({
    issuer: brand.name,
    label,
    algorithm: "SHA1",
    digits: 6,
    period,
    secret: Secret.fromBase32(secret),
  });
}

export function createTotpEnrollment(label: string): {
  secret: string;
  uri: string;
} {
  const secret = new Secret({ size: 20 }).base32;
  return { secret, uri: authenticator(secret, label).toString() };
}

/** Caller must atomically compare-and-set the returned counter before granting assurance. */
export function verifyTotpCode(input: {
  secret: string;
  code: string;
  lastCounter: number | null;
  now: number;
}): number | null {
  if (
    !/^\d{6}$/.test(input.code) ||
    !Number.isSafeInteger(input.now) ||
    input.now < 0
  )
    return null;
  if (
    input.lastCounter !== null &&
    (!Number.isSafeInteger(input.lastCounter) || input.lastCounter < 0)
  )
    return null;
  try {
    const delta = authenticator(input.secret, "admin").validate({
      token: input.code,
      timestamp: input.now,
      window: 1,
    });
    if (delta === null) return null;
    const counter = Math.floor(input.now / (period * 1_000)) + delta;
    if (
      counter < 0 ||
      (input.lastCounter !== null && counter <= input.lastCounter)
    )
      return null;
    return counter;
  } catch {
    return null;
  }
}

type FactorServices = Readonly<{
  database: DatabaseClient;
  configuration: AuthConfiguration;
}>;
function services(): FactorServices {
  return { database: getDatabase(), configuration: getAuthConfiguration() };
}
export class FactorError extends Error {}

async function passwordAdministrator(
  transaction: Prisma.TransactionClient,
  sessionId: string,
  now: number,
) {
  if (!z.uuid().safeParse(sessionId).success)
    throw new FactorError("Please sign in again.");
  const session = await transaction.session.findUnique({
    where: { id: sessionId },
    include: { user: true },
  });
  if (
    !session ||
    session.expiresAt.getTime() <= now ||
    session.user.role !== "admin" ||
    session.user.status !== "active"
  )
    throw new FactorError("Please sign in again.");
  return session;
}

function enrollmentContext(userId: string, sessionId: string) {
  return `admin-totp-enrollment:${userId}:${sessionId}`;
}
function factorContext(userId: string) {
  return `admin-totp:${userId}`;
}

export async function startAdminEnrollment(
  sessionId: string,
  input = services(),
  now = Date.now(),
) {
  return input.database.$transaction(async (transaction) => {
    const session = await passwordAdministrator(transaction, sessionId, now);
    const previous = await transaction.adminTwoFactor.findUnique({
      where: { userId: session.userId },
    });
    if (session.user.twoFactorEnabled || previous?.verifiedAt)
      throw new FactorError("Authenticator setup is already complete.");
    const key = Buffer.from(
      input.configuration.ADMIN_2FA_ENCRYPTION_KEY,
      "base64",
    );
    const context = enrollmentContext(session.userId, session.id);
    if (previous && previous.enrollmentExpiresAt.getTime() > now) {
      try {
        const secret = decryptSecret(previous.encryptedSecret, key, context);
        return {
          secret,
          uri: authenticator(
            secret,
            session.user.email ?? session.user.name,
          ).toString(),
        };
      } catch {
        throw new FactorError(
          "Setup is active in another session. Try again after it expires.",
        );
      }
    }
    const enrollment = createTotpEnrollment(
      session.user.email ?? session.user.name,
    );
    const data = {
      encryptedSecret: encryptSecret(enrollment.secret, key, context),
      enrollmentExpiresAt: new Date(now + 10 * 60_000),
      verifiedAt: null,
      lastCounter: null,
    };
    let factorId: string;
    if (previous) {
      const changed = await transaction.adminTwoFactor.updateMany({
        where: {
          id: previous.id,
          verifiedAt: null,
          enrollmentExpiresAt: { lte: new Date(now) },
          encryptedSecret: previous.encryptedSecret,
        },
        data,
      });
      if (changed.count !== 1)
        throw new FactorError("Setup changed. Please try again.");
      factorId = previous.id;
    } else {
      factorId = (
        await transaction.adminTwoFactor.create({
          data: { userId: session.userId, ...data },
        })
      ).id;
    }
    await appendAudit(transaction, {
      actorId: session.userId,
      action: "auth.enrollment.started",
      entity: "admin_two_factor",
      entityId: factorId,
      after: { twoFactorEnabled: false },
    });
    return enrollment;
  });
}

async function recordAssurance(
  transaction: Prisma.TransactionClient,
  session: Awaited<ReturnType<typeof passwordAdministrator>>,
  securityVersion: number,
  now: number,
) {
  const data = {
    userId: session.userId,
    securityVersion,
    verifiedAt: new Date(now),
    expiresAt: new Date(session.expiresAt),
  };
  return transaction.adminSessionAssurance.upsert({
    where: { sessionId: session.id },
    create: { sessionId: session.id, ...data },
    update: data,
  });
}

export async function confirmAdminEnrollment(
  sessionId: string,
  raw: unknown,
  input = services(),
  now = Date.now(),
) {
  const { code } = totpInputSchema.parse(raw);
  return input.database.$transaction(async (transaction) => {
    const session = await passwordAdministrator(transaction, sessionId, now);
    const factor = await transaction.adminTwoFactor.findUnique({
      where: { userId: session.userId },
    });
    if (
      !factor ||
      factor.verifiedAt ||
      session.user.twoFactorEnabled ||
      factor.enrollmentExpiresAt.getTime() <= now
    )
      throw new FactorError("Start authenticator setup again.");
    const key = Buffer.from(
      input.configuration.ADMIN_2FA_ENCRYPTION_KEY,
      "base64",
    );
    let secret: string;
    try {
      secret = decryptSecret(
        factor.encryptedSecret,
        key,
        enrollmentContext(session.userId, session.id),
      );
    } catch {
      throw new FactorError("Start authenticator setup in this session.");
    }
    const counter = verifyTotpCode({
      secret,
      code,
      lastCounter: factor.lastCounter,
      now,
    });
    if (counter === null)
      throw new FactorError("The code is invalid, expired or already used.");
    const claimed = await transaction.adminTwoFactor.updateMany({
      where: {
        id: factor.id,
        verifiedAt: null,
        encryptedSecret: factor.encryptedSecret,
        enrollmentExpiresAt: { gt: new Date(now) },
      },
      data: {
        encryptedSecret: encryptSecret(
          secret,
          key,
          factorContext(session.userId),
        ),
        verifiedAt: new Date(now),
        lastCounter: counter,
      },
    });
    if (claimed.count !== 1)
      throw new FactorError("Start authenticator setup again.");
    const updated = await transaction.user.updateMany({
      where: {
        id: session.userId,
        role: "admin",
        status: "active",
        securityVersion: session.user.securityVersion,
        twoFactorEnabled: false,
      },
      data: { twoFactorEnabled: true, securityVersion: { increment: 1 } },
    });
    if (updated.count !== 1) throw new FactorError("Please sign in again.");
    const securityVersion = session.user.securityVersion + 1;
    const codes = generateRecoveryCodes();
    const pepper = Buffer.from(
      input.configuration.RECOVERY_CODE_PEPPER,
      "base64",
    );
    await transaction.recoveryCode.createMany({
      data: codes.map((value) => {
        const codeHash = recoveryCodeDigest(value, session.userId, pepper);
        if (!codeHash)
          throw new FactorError("Recovery codes could not be prepared.");
        return { userId: session.userId, codeHash };
      }),
    });
    await recordAssurance(transaction, session, securityVersion, now);
    await appendAudit(transaction, {
      actorId: session.userId,
      action: "auth.factor.verified",
      entity: "admin_two_factor",
      entityId: factor.id,
      after: { twoFactorEnabled: true, securityVersion },
    });
    return { recoveryCodes: codes };
  });
}

export async function verifyAdminFactor(
  sessionId: string,
  raw: unknown,
  input = services(),
  now = Date.now(),
) {
  const { code } = totpInputSchema.parse(raw);
  await input.database.$transaction(async (transaction) => {
    const session = await passwordAdministrator(transaction, sessionId, now);
    const factor = await transaction.adminTwoFactor.findUnique({
      where: { userId: session.userId },
    });
    if (!factor?.verifiedAt || !session.user.twoFactorEnabled)
      throw new FactorError("Complete authenticator setup first.");
    const secret = decryptSecret(
      factor.encryptedSecret,
      Buffer.from(input.configuration.ADMIN_2FA_ENCRYPTION_KEY, "base64"),
      factorContext(session.userId),
    );
    const counter = verifyTotpCode({
      secret,
      code,
      lastCounter: factor.lastCounter,
      now,
    });
    if (counter === null)
      throw new FactorError("The code is invalid, expired or already used.");
    const claimed = await transaction.adminTwoFactor.updateMany({
      where: {
        id: factor.id,
        OR: [{ lastCounter: null }, { lastCounter: { lt: counter } }],
      },
      data: { lastCounter: counter },
    });
    if (claimed.count !== 1)
      throw new FactorError("The code is invalid, expired or already used.");
    await recordAssurance(
      transaction,
      session,
      session.user.securityVersion,
      now,
    );
    await appendAudit(transaction, {
      actorId: session.userId,
      action: "auth.factor.verified",
      entity: "session",
      entityId: session.id,
      after: { securityVersion: session.user.securityVersion },
    });
  });
}

export async function consumeAdminRecoveryCode(
  sessionId: string,
  raw: unknown,
  input = services(),
  now = Date.now(),
) {
  const { code } = recoveryInputSchema.parse(raw);
  await input.database.$transaction(async (transaction) => {
    const session = await passwordAdministrator(transaction, sessionId, now);
    const factor = await transaction.adminTwoFactor.findUnique({
      where: { userId: session.userId },
    });
    if (!session.user.twoFactorEnabled || !factor?.verifiedAt)
      throw new FactorError("Complete authenticator setup first.");
    const digest = recoveryCodeDigest(
      code,
      session.userId,
      Buffer.from(input.configuration.RECOVERY_CODE_PEPPER, "base64"),
    );
    if (!digest)
      throw new FactorError("The recovery code is invalid or already used.");
    const claimed = await transaction.recoveryCode.updateMany({
      where: { userId: session.userId, codeHash: digest, usedAt: null },
      data: { usedAt: new Date(now) },
    });
    if (claimed.count !== 1)
      throw new FactorError("The recovery code is invalid or already used.");
    await recordAssurance(
      transaction,
      session,
      session.user.securityVersion,
      now,
    );
    await appendAudit(transaction, {
      actorId: session.userId,
      action: "auth.recovery.used",
      entity: "session",
      entityId: session.id,
      after: { securityVersion: session.user.securityVersion },
    });
  });
}

export async function expireAdminSession(
  sessionId: string,
  input = services(),
  now = Date.now(),
) {
  await input.database.$transaction(async (transaction) => {
    const session = await passwordAdministrator(transaction, sessionId, now);
    await transaction.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(now) },
    });
    await appendAudit(transaction, {
      actorId: session.userId,
      action: "auth.logout",
      entity: "session",
      entityId: session.id,
    });
  });
}
