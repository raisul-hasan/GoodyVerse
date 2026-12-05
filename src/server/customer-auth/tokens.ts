import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import type { DatabaseClient } from "../db/client";
import type { CustomerConfiguration } from "../config/env-schema";
import type { EmailProvider } from "../email/types";
import { keyedDigest } from "../security/crypto";
import { reserveRateLimit } from "../security/rate-limit";
import { hashPassword } from "../auth/password";
import {
  proofMetadataSchema,
  proofTokenSchema,
  type ProofPurpose,
} from "./schemas";
import {
  emailCooldownMs,
  proofMessage,
  resetSeconds,
  verificationSeconds,
} from "./policy";

export class CustomerProofError extends Error {
  constructor() {
    super(proofMessage);
  }
}
export function proofIdentifier(
  purpose: ProofPurpose,
  token: string,
  configuration: CustomerConfiguration,
) {
  return `customer-${purpose}:${keyedDigest(`customer-proof:${proofTokenSchema.parse(token)}`, Buffer.from(configuration.CUSTOMER_AUTH_SECRET, "base64"))}`;
}
function emailDigest(email: string, configuration: CustomerConfiguration) {
  return keyedDigest(
    `customer-email:${email}`,
    Buffer.from(configuration.CUSTOMER_AUTH_SECRET, "base64"),
  );
}
export async function sendCustomerProof(
  database: DatabaseClient,
  configuration: CustomerConfiguration,
  provider: EmailProvider,
  email: string,
  purpose: ProofPurpose,
  now = new Date(),
) {
  const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  await reserveRateLimit(
    database,
    {
      scope: `customer-${purpose}-mail`,
      identifier: email,
      limit: 3,
      windowMs: 15 * 60_000,
    },
    pepper,
    now.getTime(),
  );
  await reserveRateLimit(
    database,
    {
      scope: `customer-${purpose}-cooldown`,
      identifier: email,
      limit: 1,
      windowMs: emailCooldownMs,
    },
    pepper,
    now.getTime(),
  );
  const token = randomBytes(32).toString("base64url");
  const issued = await database.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        securityVersion: true,
      },
    });
    if (
      !user ||
      user.role !== "customer" ||
      user.status !== "active" ||
      !user.email ||
      (purpose === "verify" && user.emailVerified)
    )
      return false;
    const metadata = proofMetadataSchema.parse({
      purpose,
      userId: user.id,
      emailDigest: emailDigest(user.email, configuration),
      securityVersion: user.securityVersion,
    });
    await transaction.verification.create({
      data: {
        identifier: proofIdentifier(purpose, token, configuration),
        value: JSON.stringify(metadata),
        expiresAt: new Date(
          now.getTime() +
            1000 * (purpose === "verify" ? verificationSeconds : resetSeconds),
        ),
      },
    });
    return true;
  });
  if (!issued) return;
  // Delivery failure never discloses account existence or grants verification.
  try {
    await provider.send({
      id: randomUUID(),
      createdAt: now.toISOString(),
      to: email,
      purpose,
      link: `${new URL(configuration.BETTER_AUTH_URL).origin}/sign-in/${purpose === "verify" ? "verify-email" : "reset-password"}#${token}`,
    });
  } catch {
    console.error("Customer email preview delivery failed.");
  }
}

export async function consumeCustomerProof(
  database: DatabaseClient,
  configuration: CustomerConfiguration,
  purpose: ProofPurpose,
  rawToken: string,
  password?: string,
  now = new Date(),
) {
  const parsedToken = proofTokenSchema.safeParse(rawToken);
  if (!parsedToken.success || (purpose === "reset" && password === undefined))
    throw new CustomerProofError();
  const identifier = proofIdentifier(purpose, parsedToken.data, configuration);
  const record = await database.verification.findFirst({
    where: { identifier },
    select: { id: true, value: true },
  });
  if (!record) throw new CustomerProofError();
  let metadata: ReturnType<typeof proofMetadataSchema.parse>;
  try {
    metadata = proofMetadataSchema.parse(JSON.parse(record.value));
  } catch {
    throw new CustomerProofError();
  }
  if (metadata.purpose !== purpose) throw new CustomerProofError();
  const passwordHash =
    purpose === "reset" ? await hashPassword(password!) : null;
  return database.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { id: metadata.userId },
      select: {
        email: true,
        role: true,
        status: true,
        securityVersion: true,
        emailVerified: true,
      },
    });
    if (
      !user?.email ||
      user.role !== "customer" ||
      user.status !== "active" ||
      user.securityVersion !== metadata.securityVersion ||
      emailDigest(user.email, configuration) !== metadata.emailDigest ||
      (purpose === "verify" && user.emailVerified)
    )
      throw new CustomerProofError();
    // Version claim acquires the user lock before consuming proofs/credentials/sessions.
    const claimed = await transaction.user.updateMany({
      where: {
        id: metadata.userId,
        role: "customer",
        status: "active",
        email: user.email,
        securityVersion: metadata.securityVersion,
        ...(purpose === "verify" ? { emailVerified: false } : {}),
      },
      data: {
        securityVersion: { increment: 1 },
        ...(purpose === "verify"
          ? { emailVerified: true, emailVerifiedAt: now }
          : {}),
      },
    });
    if (claimed.count !== 1) throw new CustomerProofError();
    const consumed = await transaction.verification.deleteMany({
      where: { identifier, value: record.value, expiresAt: { gt: now } },
    });
    if (consumed.count !== 1) throw new CustomerProofError();
    if (passwordHash) {
      const changed = await transaction.account.updateMany({
        where: {
          userId: metadata.userId,
          providerId: "credential",
          accountId: metadata.userId,
        },
        data: { password: passwordHash },
      });
      if (changed.count !== 1) throw new CustomerProofError();
      await transaction.session.deleteMany({
        where: { userId: metadata.userId },
      });
    }
    await transaction.auditLog.create({
      data: {
        actorId: metadata.userId,
        action:
          purpose === "verify"
            ? "customer.email.verified"
            : "customer.password.reset",
        entity: "user",
        entityId: metadata.userId,
        after: { securityVersion: metadata.securityVersion + 1 },
      },
    });
    return metadata.userId;
  });
}
