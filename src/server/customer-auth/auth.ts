import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import type { DatabaseClient } from "../db/client";
import type { CustomerConfiguration } from "../config/env-schema";
import type { EmailProvider } from "../email/types";
import { hashPassword, verifyPassword } from "../auth/password";
import { sendCustomerProof } from "./tokens";
import {
  customerBrowserSessionSeconds,
  customerSessionSeconds,
} from "./policy";

export function createCustomerAuth(
  database: DatabaseClient,
  configuration: CustomerConfiguration,
  email: EmailProvider,
) {
  return betterAuth({
    appName: "Goody Verse customer accounts",
    baseURL: configuration.BETTER_AUTH_URL,
    basePath: "/api/customer-auth",
    secret: configuration.CUSTOMER_AUTH_SECRET,
    trustedOrigins: [new URL(configuration.BETTER_AUTH_URL).origin],
    database: prismaAdapter(database, {
      provider: "postgresql",
      transaction: true,
      debugLogs: false,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
      autoSignIn: false,
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      password: { hash: hashPassword, verify: verifyPassword },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user }) => {
        try {
          await sendCustomerProof(
            database,
            configuration,
            email,
            user.email,
            "verify",
          );
        } catch {
          /* Generic registration reply; explicit resend provides rate feedback. */
        }
      },
    },
    session: {
      expiresIn: customerSessionSeconds,
      disableSessionRefresh: true,
      deferSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    account: { accountLinking: { enabled: false } },
    advanced: {
      useSecureCookies: true,
      cookiePrefix: "goody-verse-customer",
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
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              role: "customer",
              status: "active",
              emailVerified: false,
              emailVerifiedAt: null,
              twoFactorEnabled: false,
              securityVersion: 0,
            },
          }),
        },
      },
      session: {
        create: {
          before: async (session, context) => {
            const user = await database.user.findUnique({
              where: { id: session.userId },
              select: {
                role: true,
                status: true,
                emailVerified: true,
                emailVerifiedAt: true,
              },
            });
            if (
              !user ||
              user.role !== "customer" ||
              user.status !== "active" ||
              !user.emailVerified ||
              !user.emailVerifiedAt
            )
              return false;
            const seconds =
              context?.body?.rememberMe === true
                ? customerSessionSeconds
                : customerBrowserSessionSeconds;
            return {
              data: {
                ...session,
                expiresAt: new Date(
                  Math.min(
                    session.expiresAt.getTime(),
                    Date.now() + seconds * 1000,
                  ),
                ),
                ipAddress: null,
                userAgent: null,
              },
            };
          },
        },
      },
    },
    rateLimit: { enabled: true },
    telemetry: { enabled: false },
    logger: {
      level: "error",
      log: () => {
        console.error("Customer authentication service event.");
      },
    },
  });
}
export type CustomerAuth = ReturnType<typeof createCustomerAuth>;
