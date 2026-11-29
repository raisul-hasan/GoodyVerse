import QRCode from "qrcode";
import { z } from "zod";
import { getAuthConfiguration } from "@/server/config/env";
import { getDatabase } from "@/server/db/client";
import { readPasswordSession } from "@/server/auth/admin-session";
import { sessionCookieName } from "@/server/auth/auth";
import {
  startAdminEnrollment,
  confirmAdminEnrollment,
  verifyAdminFactor,
  consumeAdminRecoveryCode,
  expireAdminSession,
  FactorError,
} from "@/server/auth/two-factor";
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
export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
) {
  const { action } = await context.params;
  if (!["enroll", "confirm", "verify", "recover", "logout"].includes(action))
    return Response.json(
      { ok: false, error: "Not found." },
      { status: 404, headers: privateHeaders },
    );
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
  let input: unknown;
  try {
    input = await readBoundedJson(request);
    if (action === "enroll" || action === "logout")
      z.object({}).strict().parse(input);
  } catch {
    return Response.json(
      { ok: false, error: "Check this form and try again." },
      { status: 400, headers: privateHeaders },
    );
  }
  try {
    const session = await readPasswordSession(request.headers);
    if (action === "logout") {
      if (session) await expireAdminSession(session.id);
      const headers = new Headers(privateHeaders);
      for (const name of [
        sessionCookieName,
        "__Secure-goody-verse.dont_remember",
      ])
        headers.append(
          "set-cookie",
          `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        );
      return Response.json({ ok: true, next: "/sign-in/admin" }, { headers });
    }
    if (!session)
      return Response.json(
        { ok: false, error: "Please sign in again." },
        { status: 401, headers: privateHeaders },
      );
    const database = getDatabase();
    const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
    const keys = [
      await reserveRateLimit(
        database,
        {
          scope: "factor-account",
          identifier: session.userId,
          limit: 5,
          windowMs: 15 * 60_000,
        },
        pepper,
      ),
      await reserveRateLimit(
        database,
        {
          scope: "factor-ip",
          identifier: address,
          limit: 20,
          windowMs: 15 * 60_000,
        },
        pepper,
      ),
    ];
    if (action === "enroll") {
      const enrollment = await startAdminEnrollment(session.id);
      const qrCode = await QRCode.toDataURL(enrollment.uri, {
        width: 256,
        margin: 2,
      });
      await creditSuccessfulAttempt(database, keys);
      return Response.json(
        { ok: true, secret: enrollment.secret, qrCode },
        { headers: privateHeaders },
      );
    }
    if (action === "confirm") {
      const result = await confirmAdminEnrollment(session.id, input);
      await creditSuccessfulAttempt(database, keys);
      return Response.json(
        { ok: true, recoveryCodes: result.recoveryCodes },
        { headers: privateHeaders },
      );
    }
    if (action === "verify") await verifyAdminFactor(session.id, input);
    else await consumeAdminRecoveryCode(session.id, input);
    await creditSuccessfulAttempt(database, keys);
    return Response.json(
      { ok: true, next: "/admin" },
      { headers: privateHeaders },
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
    if (error instanceof FactorError)
      return Response.json(
        { ok: false, error: error.message },
        { status: 400, headers: privateHeaders },
      );
    return Response.json(
      {
        ok: false,
        error: "Verification could not complete. Check the form and try again.",
      },
      { status: 400, headers: privateHeaders },
    );
  }
}
