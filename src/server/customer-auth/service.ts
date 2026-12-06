import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient } from "../db/client";
import { getCustomerConfiguration, shoppingEnabled } from "../config/env";
import { readGuestToken, shoppingCookie } from "../shopping/cookies";
import { orderCookie } from "../checkout/cookies";
import { mergeGuestShopping } from "../shopping/merge";
import type { CustomerConfiguration } from "../config/env-schema";
import type { EmailProvider } from "../email/types";
import {
  PreviewEmailProvider,
  previewOwnership,
} from "../email/preview-provider";
import { hashPassword } from "../auth/password";
import {
  assertSameOrigin,
  readBoundedJson,
  verifiedClientAddress,
} from "../security/origin";
import {
  reserveRateLimit,
  creditSuccessfulAttempt,
  RateLimitError,
} from "../security/rate-limit";
import { createCustomerAuth } from "./auth";
import { readCustomerSession } from "./session";
import {
  consumeCustomerProof,
  CustomerProofError,
  sendCustomerProof,
} from "./tokens";
import {
  registerSchema,
  customerSignInSchema,
  requestEmailSchema,
  verifyEmailSchema,
  resetPasswordSchema,
  emptySchema,
} from "./schemas";
import {
  acceptedMessage,
  credentialMessage,
  customerCookieName,
} from "./policy";

export const customerPrivateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
  "Referrer-Policy": "no-referrer",
};
const actions = [
  "register",
  "sign-in",
  "sign-out",
  "request-verification",
  "verify-email",
  "request-reset",
  "reset-password",
] as const;
const actionSchema = z.enum(actions);
function reply(
  data: { ok: boolean; message?: string; error?: string; next?: string },
  status = 200,
  cookies: readonly string[] = [],
) {
  const headers = new Headers(customerPrivateHeaders);
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return Response.json(data, { status, headers });
}
export function createCustomerServices(
  database: DatabaseClient,
  configuration: CustomerConfiguration,
  email: EmailProvider,
  withShopping = false,
) {
  const auth = createCustomerAuth(database, configuration, email);
  const services = { database, configuration, auth };
  const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  async function providerRequest(
    path: string,
    body: unknown,
    headers: Headers,
  ) {
    const safe = new Headers({
      "content-type": "application/json",
      origin: new URL(configuration.BETTER_AUTH_URL).origin,
    });
    const cookie = headers
      .get("cookie")
      ?.split(";")
      .map((part) => part.trim())
      .filter((part) => part.startsWith("__Secure-goody-verse-customer."))
      .join("; ");
    if (cookie) safe.set("cookie", cookie);
    return auth.handler(
      new Request(
        `${new URL(configuration.BETTER_AUTH_URL).origin}/api/customer-auth/${path}`,
        { method: "POST", headers: safe, body: JSON.stringify(body) },
      ),
    );
  }
  async function handle(request: Request) {
    const url = new URL(request.url);
    const checked = actionSchema.safeParse(
      url.pathname.slice("/api/customer-auth/".length),
    );
    if (
      request.method !== "POST" ||
      !url.pathname.startsWith("/api/customer-auth/") ||
      url.search ||
      !checked.success
    )
      return reply({ ok: false, error: "Not found." }, 404);
    let address: string;
    try {
      assertSameOrigin(request, configuration.BETTER_AUTH_URL);
      address = verifiedClientAddress(request, pepper);
    } catch {
      return reply(
        { ok: false, error: "Reload the secure preview and try again." },
        403,
      );
    }
    const action = checked.data;
    try {
      const raw = await readBoundedJson(request);
      const ipLimit =
        action === "register" ||
        action === "verify-email" ||
        action === "reset-password"
          ? 100
          : 50;
      const ipKey = await reserveRateLimit(
        database,
        {
          scope: `customer-${action}-ip`,
          identifier: address,
          limit: ipLimit,
          windowMs: action === "register" ? 3_600_000 : 900_000,
        },
        pepper,
      );
      if (action === "register") {
        const input = registerSchema.parse(raw);
        await reserveRateLimit(
          database,
          {
            scope: "customer-register-email",
            identifier: input.email,
            limit: 5,
            windowMs: 3_600_000,
          },
          pepper,
        );
        if (input.website) return reply({ ok: true, message: acceptedMessage });
        const existing = await database.user.findFirst({
          where: { email: { equals: input.email, mode: "insensitive" } },
          select: { id: true, role: true, status: true, emailVerified: true },
        });
        if (existing) {
          await hashPassword(input.password); // Comparable password work; privileged identities remain untouched.
          if (
            existing.role === "customer" &&
            existing.status === "active" &&
            !existing.emailVerified
          ) {
            try {
              await sendCustomerProof(
                database,
                configuration,
                email,
                input.email,
                "verify",
              );
            } catch (error) {
              if (!(error instanceof RateLimitError)) throw error;
            }
          }
        } else {
          // Public reply omits all provider user/token data, including duplicate-email race responses.
          await providerRequest(
            "sign-up/email",
            { name: input.name, email: input.email, password: input.password },
            request.headers,
          );
        }
        return reply({ ok: true, message: acceptedMessage });
      }
      if (action === "request-verification" || action === "request-reset") {
        const input = requestEmailSchema.parse(raw);
        if (!input.website)
          await sendCustomerProof(
            database,
            configuration,
            email,
            input.email,
            action === "request-reset" ? "reset" : "verify",
          );
        return reply({ ok: true, message: acceptedMessage });
      }
      if (action === "sign-in") {
        const input = customerSignInSchema.parse(raw);
        const accountKey = await reserveRateLimit(
          database,
          {
            scope: "customer-login-email",
            identifier: input.email,
            limit: 5,
            windowMs: 900_000,
          },
          pepper,
        );
        if (input.website)
          return reply({ ok: false, error: credentialMessage }, 401);
        const before = await database.user.findUnique({
          where: { email: input.email },
          select: { id: true, securityVersion: true },
        });
        const response = await providerRequest(
          "sign-in/email",
          {
            email: input.email,
            password: input.password,
            rememberMe: input.rememberMe,
          },
          request.headers,
        );
        if (!response.ok)
          return reply({ ok: false, error: credentialMessage }, 401);
        const cookies = response.headers.getSetCookie();
        const session = await readCustomerSession(
          new Headers({
            cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; "),
          }),
          services,
        );
        if (
          !session ||
          !before ||
          before.id !== session.userId ||
          before.securityVersion !== session.user.securityVersion
        ) {
          if (session)
            await database.session.deleteMany({
              where: { id: session.id, userId: session.userId },
            });
          return reply({ ok: false, error: credentialMessage }, 401);
        }
        if (withShopping) {
          try {
            const merged = await mergeGuestShopping(
              database,
              {
                kind: "customer",
                userId: session.userId,
                sessionId: session.id,
                securityVersion: session.user.securityVersion,
              },
              readGuestToken(request.headers),
            );
            if (merged !== "pending") cookies.push(shoppingCookie(null));
          } catch {
            /* Fresh authority is checked below; ordinary merge conflicts retain the guest list. */
          }
          const current = await readCustomerSession(
            new Headers({
              cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; "),
            }),
            services,
          );
          if (
            !current ||
            current.user.securityVersion !== before.securityVersion
          )
            return reply({ ok: false, error: credentialMessage }, 401);
        }
        await creditSuccessfulAttempt(database, [ipKey, accountKey]);
        return reply({ ok: true, next: "/account" }, 200, cookies);
      }
      if (action === "sign-out") {
        emptySchema.parse(raw);
        const session = await readCustomerSession(request.headers, services);
        if (session) {
          await database.$transaction(async (transaction) => {
            const user = await transaction.user.findUnique({
              where: { id: session.userId },
              select: { role: true, status: true, securityVersion: true },
            });
            if (user?.role !== "customer") return;
            await transaction.session.deleteMany({
              where: { id: session.id, userId: session.userId },
            });
            await transaction.auditLog.create({
              data: {
                actorId: session.userId,
                action: "customer.logout",
                entity: "session",
                entityId: session.id,
              },
            });
          });
        }
        return reply({ ok: true, next: "/sign-in" }, 200, [
          `${customerCookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
          "__Secure-goody-verse-customer.dont_remember=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
          ...(withShopping ? [shoppingCookie(null)] : []),
          orderCookie(null),
        ]);
      }
      const input =
        action === "verify-email"
          ? verifyEmailSchema.parse(raw)
          : resetPasswordSchema.parse(raw);
      await reserveRateLimit(
        database,
        {
          scope: `customer-${action}-proof`,
          identifier: input.token,
          limit: 10,
          windowMs: 900_000,
        },
        pepper,
      );
      await consumeCustomerProof(
        database,
        configuration,
        action === "verify-email" ? "verify" : "reset",
        input.token,
        action === "reset-password"
          ? resetPasswordSchema.parse(raw).password
          : undefined,
      );
      return reply({
        ok: true,
        next: "/sign-in",
        message:
          action === "verify-email"
            ? "Email verified. You can now sign in."
            : "Password updated. Sign in with your new password.",
      });
    } catch (error) {
      if (error instanceof RateLimitError) {
        const response = reply({ ok: false, error: error.message }, 429);
        response.headers.set("Retry-After", String(error.retryAfter));
        return response;
      }
      if (error instanceof CustomerProofError)
        return reply({ ok: false, error: error.message }, 400);
      if (error instanceof z.ZodError)
        return reply(
          {
            ok: false,
            error:
              "Check the form fields and try again. Passwords need 12–128 characters.",
          },
          400,
        );
      return reply(
        {
          ok: false,
          error: "This request could not complete. Please try again.",
        },
        503,
      );
    }
  }
  return { ...services, handle, email };
}
type CustomerServices = ReturnType<typeof createCustomerServices>;
const state = globalThis as typeof globalThis & {
  goodyVerseCustomerServices?: CustomerServices;
};
export async function getCustomerServices() {
  const configuration = getCustomerConfiguration();
  await previewOwnership(configuration);
  state.goodyVerseCustomerServices ??= createCustomerServices(
    getDatabase(),
    configuration,
    new PreviewEmailProvider(configuration),
    shoppingEnabled(),
  );
  return state.goodyVerseCustomerServices;
}
