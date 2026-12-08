import {
  readPasswordSession,
  assertTransactionAdmin,
} from "@/server/auth/admin-session";
import { getDatabase } from "@/server/db/client";
import { getAuthConfiguration } from "@/server/config/env";
import { assertSameOrigin, readBoundedJson } from "@/server/security/origin";
import { reserveRateLimit, RateLimitError } from "@/server/security/rate-limit";
import { prepareUpload } from "@/server/media/upload-intents";
import { CatalogError } from "@/server/catalog/schemas";
export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie",
};
export async function POST(request: Request) {
  try {
    const config = getAuthConfiguration();
    assertSameOrigin(request, config.BETTER_AUTH_URL);
    const session = await readPasswordSession(request.headers);
    if (!session) throw new Error();
    const database = getDatabase();
    await database.$transaction((t) =>
      assertTransactionAdmin(t, session.id, "media.upload"),
    );
    await reserveRateLimit(
      database,
      {
        scope: "media-upload",
        identifier: session.userId,
        limit: 20,
        windowMs: 15 * 60_000,
      },
      Buffer.from(config.RATE_LIMIT_PEPPER, "base64"),
    );
    const upload = await prepareUpload(
      session.id,
      await readBoundedJson(request),
    );
    return Response.json({ ok: true, upload }, { headers });
  } catch (e) {
    return Response.json(
      {
        ok: false,
        error:
          e instanceof CatalogError || e instanceof RateLimitError
            ? e.message
            : "This image upload could not be prepared.",
      },
      {
        status: e instanceof RateLimitError ? 429 : 403,
        headers: {
          ...headers,
          ...(e instanceof RateLimitError
            ? { "Retry-After": String(e.retryAfter) }
            : {}),
        },
      },
    );
  }
}
