import { verifyGuardBody } from "@/server/http/guard-protocol";
import { cleanupExpiredUploads } from "@/server/media/upload-intents";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const headers = {
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  };
  try {
    if (
      process.env.APP_ENV !== "production" ||
      process.env.MEDIA_QUARANTINE_CLEANUP_ENABLED !== "true" ||
      request.headers.get("content-type") !== "application/json" ||
      !request.body
    )
      throw new Error();
    const reader = request.body.getReader(),
      chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const c = await reader.read();
      if (c.done) break;
      size += c.value.byteLength;
      if (size > 128) {
        await reader.cancel();
        throw new Error();
      }
      chunks.push(c.value);
    }
    const body = Buffer.concat(chunks).toString("utf8");
    if (
      body !== JSON.stringify({ purpose: "expired-quarantine-cleanup" }) ||
      !(await verifyGuardBody(
        body,
        request.headers,
        process.env.CRON_SECRET ?? "",
      ))
    )
      throw new Error();
    return Response.json(await cleanupExpiredUploads(), { headers });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 403, headers });
  }
}
