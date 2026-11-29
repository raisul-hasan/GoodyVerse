import { getAuthConfiguration } from "@/server/config/env";
import { getDatabase } from "@/server/db/client";
import { getAuth } from "@/server/auth/auth";
import { readPasswordSession } from "@/server/auth/admin-session";
import { adminSignInSchema } from "@/server/auth/schemas";
import { appendAudit } from "@/server/audit/service";
import {
  assertSameOrigin,
  readBoundedJson,
  verifiedClientAddress,
} from "@/server/security/origin";
import {
  reserveRateLimit,
  creditSuccessfulAttempt,
  RateLimitError,
} from "@/server/security/rate-limit";

const privateHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie" };
export function GET() {
  return Response.json(
    { ok: false, error: "Not found." },
    { status: 404, headers: privateHeaders },
  );
}

export async function POST(request: Request) {
  if (new URL(request.url).pathname !== "/api/auth/sign-in/email") return GET();
  const configuration = getAuthConfiguration();
  let address: string;
  try {
    assertSameOrigin(request, configuration.BETTER_AUTH_URL);
    address = verifiedClientAddress(
      request,
      Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64"),
    );
  } catch {
    return Response.json(
      {
        ok: false,
        error: "Open the secure preview, reload this page and try again.",
      },
      { status: 403, headers: privateHeaders },
    );
  }
  let input: ReturnType<typeof adminSignInSchema.parse>;
  try {
    input = adminSignInSchema.parse(await readBoundedJson(request));
  } catch {
    return Response.json(
      { ok: false, error: "Check your email and password and try again." },
      { status: 400, headers: privateHeaders },
    );
  }
  const database = getDatabase();
  const auth = getAuth();
  try {
    const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
    const keys = [
      await reserveRateLimit(
        database,
        {
          scope: "login-account",
          identifier: input.email,
          limit: 5,
          windowMs: 15 * 60_000,
        },
        pepper,
      ),
      await reserveRateLimit(
        database,
        {
          scope: "login-ip",
          identifier: address,
          limit: 20,
          windowMs: 15 * 60_000,
        },
        pepper,
      ),
    ];
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    headers.delete("x-forwarded-for");
    const response = await auth.handler(
      new Request(
        `${new URL(configuration.BETTER_AUTH_URL).origin}/api/auth/sign-in/email`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({ ...input, rememberMe: false }),
        },
      ),
    );
    if (!response.ok)
      return Response.json(
        { ok: false, error: "The email or password is incorrect." },
        { status: 401, headers: privateHeaders },
      );
    const cookies = response.headers.getSetCookie();
    const session = await readPasswordSession(
      new Headers({
        cookie: cookies.map((value) => value.split(";")[0]).join("; "),
      }),
      { database, auth },
    );
    if (!session)
      return Response.json(
        { ok: false, error: "The email or password is incorrect." },
        { status: 401, headers: privateHeaders },
      );
    await database.$transaction((transaction) =>
      appendAudit(transaction, {
        actorId: session.userId,
        action: "auth.password.accepted",
        entity: "session",
        entityId: session.id,
        after: {
          twoFactorEnabled: session.user.twoFactorEnabled,
          securityVersion: session.user.securityVersion,
        },
      }),
    );
    await creditSuccessfulAttempt(database, keys);
    const resultHeaders = new Headers(privateHeaders);
    for (const cookie of cookies) resultHeaders.append("set-cookie", cookie);
    // Session tokens/user payloads from the provider are never returned to browser JavaScript.
    return Response.json(
      {
        ok: true,
        next:
          session.user.twoFactorEnabled && session.user.twoFactor?.verifiedAt
            ? "/sign-in/admin/two-factor"
            : "/sign-in/admin/enroll",
      },
      { headers: resultHeaders },
    );
  } catch (error) {
    if (error instanceof RateLimitError)
      return Response.json(
        { ok: false, error: error.message },
        {
          status: 429,
          headers: {
            ...privateHeaders,
            "Retry-After": String(error.retryAfter),
          },
        },
      );
    return Response.json(
      { ok: false, error: "Sign-in could not complete. Please try again." },
      { status: 503, headers: privateHeaders },
    );
  }
}
