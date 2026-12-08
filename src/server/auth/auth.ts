import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { getAuthConfiguration } from "../config/env";
import type { AuthConfiguration } from "../config/env-schema";
import { hashPassword, verifyPassword } from "./password";
import { brand } from "../../config/brand";
import { bootstrapAdminSchema } from "./schemas";
import { hostedDeployment } from "../config/deployment";

export const adminSessionSeconds = 12 * 60 * 60;
export const sessionCookieName = "__Secure-goody-verse.session_token";

/** The caller must own one transaction; the unique event also guards concurrent setup. */
export async function createFirstDevelopmentAdministrator(
  transaction: Prisma.TransactionClient,
  input: unknown,
) {
  return createFirstAdministrator(
    transaction,
    input,
    "first-development-admin",
  );
}
/** Operator script only; never exposed through a route or public registration. */
export async function createFirstProductionAdministrator(
  transaction: Prisma.TransactionClient,
  input: unknown,
) {
  hostedDeployment();
  return createFirstAdministrator(transaction, input, "first-production-admin");
}
async function createFirstAdministrator(
  transaction: Prisma.TransactionClient,
  input: unknown,
  eventKey: "first-development-admin" | "first-production-admin",
) {
  const parsed = bootstrapAdminSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid private bootstrap input.");
  if (
    (await transaction.user.count({ where: { role: "admin" } })) ||
    (await transaction.bootstrapEvent.findUnique({
      where: { key: eventKey },
    }))
  )
    throw new Error("Bootstrap already completed.");
  const passwordHash = await hashPassword(parsed.data.password);
  const user = await transaction.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      role: "admin",
      status: "active",
      twoFactorEnabled: false,
    },
  });
  await transaction.account.create({
    data: {
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: passwordHash,
    },
  });
  await transaction.bootstrapEvent.create({
    data: { key: eventKey, userId: user.id },
  });
  // Fixed structural fields only; setup precedes the ordinary 2FA action guard.
  await transaction.auditLog.create({
    data: {
      actorId: user.id,
      action: "auth.bootstrap",
      entity: "user",
      entityId: user.id,
      after: { role: "admin", twoFactorEnabled: false },
    },
  });
  return user.id;
}

export function createAuth(
  database: DatabaseClient,
  configuration: AuthConfiguration,
) {
  return betterAuth({
    appName: brand.name,
    baseURL: configuration.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: configuration.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(configuration.BETTER_AUTH_URL).origin],
    database: prismaAdapter(database, {
      provider: "postgresql",
      transaction: true,
      debugLogs: false,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: false,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      password: { hash: hashPassword, verify: verifyPassword },
    },
    session: {
      expiresIn: adminSessionSeconds,
      disableSessionRefresh: true,
      deferSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    account: { accountLinking: { enabled: false } },
    advanced: {
      useSecureCookies: true,
      cookiePrefix: "goody-verse",
      defaultCookieAttributes: {
        secure: true,
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      },
      database: { generateId: "uuid" },
      ipAddress: { disableIpTracking: true },
      disableCSRFCheck: false,
      disableOriginCheck: false,
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await database.user.findUnique({
              where: { id: session.userId },
              select: { role: true, status: true },
            });
            if (!user || user.role !== "admin" || user.status !== "active")
              return false;
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
        },
      },
    },
    // Shared DB limits are added by the application; retain the provider's own limiter too.
    rateLimit: { enabled: true },
    telemetry: { enabled: false },
    logger: {
      level: "error",
      log: (level) => {
        console.error("Authentication service event", { level });
      },
    },
  });
}
export type AuthProvider = ReturnType<typeof createAuth>;
const state = globalThis as typeof globalThis & {
  goodyVerseAuth?: AuthProvider;
};
export function getAuth(): AuthProvider {
  state.goodyVerseAuth ??= createAuth(getDatabase(), getAuthConfiguration());
  return state.goodyVerseAuth;
}
