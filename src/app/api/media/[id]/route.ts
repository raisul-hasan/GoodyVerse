import { readPasswordSession } from "@/server/auth/admin-session";
import { readMediaBytes } from "@/server/media/service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    Vary: "Cookie",
  };
  try {
    const query = new URL(request.url).searchParams;
    if (
      [...query.keys()].some(
        (key) => !["preview", "rendition"].includes(key),
      ) ||
      query.getAll("preview").length > 1 ||
      query.getAll("rendition").length > 1 ||
      (query.has("preview") && query.get("preview") !== "1")
    )
      throw new Error("Invalid image request");
    const preview = query.get("preview") === "1";
    const session = preview ? await readPasswordSession(request.headers) : null;
    const bytes = await readMediaBytes(
      {
        id: (await context.params).id,
        preview,
        rendition: query.get("rendition") ?? "720",
      },
      session?.id ?? null,
    );
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(Uint8Array.from(bytes));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        ...headers,
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": "inline",
      },
    });
  } catch {
    return new Response("Image unavailable", { status: 404, headers });
  }
}
