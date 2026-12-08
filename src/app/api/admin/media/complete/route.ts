import { readPasswordSession } from "@/server/auth/admin-session";
import { getAuthConfiguration } from "@/server/config/env";
import { assertSameOrigin, readBoundedJson } from "@/server/security/origin";
import { completeUpload } from "@/server/media/upload-intents";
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
    assertSameOrigin(request, getAuthConfiguration().BETTER_AUTH_URL);
    const session = await readPasswordSession(request.headers);
    if (!session) throw new Error();
    return Response.json(
      {
        ok: true,
        media: await completeUpload(session.id, await readBoundedJson(request)),
      },
      { headers },
    );
  } catch (e) {
    return Response.json(
      {
        ok: false,
        error:
          e instanceof CatalogError
            ? e.message
            : "This upload could not be completed.",
      },
      { status: 403, headers },
    );
  }
}
