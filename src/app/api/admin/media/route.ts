import { getAuthConfiguration } from "@/server/config/env";
import { getDatabase } from "@/server/db/client";
import {
  readPasswordSession,
  assertTransactionAdmin,
} from "@/server/auth/admin-session";
import { assertSameOrigin } from "@/server/security/origin";
import { reserveRateLimit, RateLimitError } from "@/server/security/rate-limit";
import { CatalogError } from "@/server/catalog/schemas";
import { listMedia, uploadMedia } from "@/server/media/service";
import { maxImageInputBytes } from "@/server/media/schemas";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  Vary: "Cookie",
};
export async function GET(request: Request) {
  try {
    const session = await readPasswordSession(request.headers);
    if (!session)
      return Response.json(
        { ok: false, error: "Please sign in again." },
        { status: 401, headers: privateHeaders },
      );
    return Response.json(
      { ok: true, media: await listMedia(session.id) },
      { headers: privateHeaders },
    );
  } catch {
    return Response.json(
      { ok: false, error: "The media library is unavailable." },
      { status: 403, headers: privateHeaders },
    );
  }
}
export async function POST(request: Request) {
  if (
    process.env.APP_ENV === "production" ||
    process.env.NEXT_PUBLIC_UPLOAD_TRANSPORT === "signed"
  )
    return Response.json(
      { ok: false, error: "Use the private staged image upload." },
      { status: 404, headers: privateHeaders },
    );
  const configuration = getAuthConfiguration();
  try {
    assertSameOrigin(request, configuration.BETTER_AUTH_URL);
  } catch {
    return Response.json(
      { ok: false, error: "Reload the secure admin page and try again." },
      { status: 403, headers: privateHeaders },
    );
  }
  let sessionId: string;
  const database = getDatabase();
  try {
    const session = await readPasswordSession(request.headers);
    if (!session)
      return Response.json(
        { ok: false, error: "Please sign in again." },
        { status: 401, headers: privateHeaders },
      );
    sessionId = session.id;
    await database.$transaction((transaction) =>
      assertTransactionAdmin(transaction, sessionId, "media.upload"),
    );
    await reserveRateLimit(
      database,
      {
        scope: "media-upload",
        identifier: session.userId,
        limit: 20,
        windowMs: 15 * 60_000,
      },
      Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64"),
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
      { ok: false, error: "You do not have permission to upload images." },
      { status: 403, headers: privateHeaders },
    );
  }
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (
      !/^multipart\/form-data;\s*boundary=/i.test(contentType) ||
      !request.body
    )
      throw new CatalogError("Choose an image and add alt text.");
    const chunks: Uint8Array[] = [];
    const reader = request.body.getReader();
    let length = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > maxImageInputBytes + 65_536) {
        await reader.cancel();
        throw new CatalogError("Each image must be no larger than 10 MB.");
      }
      chunks.push(chunk.value);
    }
    const form = await new Request(configuration.BETTER_AUTH_URL, {
      method: "POST",
      headers: { "content-type": contentType },
      body: Uint8Array.from(Buffer.concat(chunks)),
    }).formData();
    if (
      [...form.keys()].length !== 2 ||
      !form.has("image") ||
      !form.has("metadata")
    )
      throw new CatalogError("Upload one image at a time.");
    const image = form.get("image");
    const text = form.get("metadata");
    if (
      !(image instanceof File) ||
      typeof text !== "string" ||
      text.length > 4096 ||
      image.size > maxImageInputBytes
    )
      throw new CatalogError("Choose a JPEG, PNG or WebP up to 10 MB.");
    const metadata: unknown = JSON.parse(text);
    const media = await uploadMedia(sessionId, {
      metadata,
      bytes: new Uint8Array(await image.arrayBuffer()),
      declaredType: image.type,
    });
    return Response.json({ ok: true, media }, { headers: privateHeaders });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error:
          error instanceof CatalogError
            ? error.message
            : "This image could not be uploaded. Check its format and try again.",
      },
      { status: 400, headers: privateHeaders },
    );
  }
}
