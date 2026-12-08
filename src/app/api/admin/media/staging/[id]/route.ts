import {
  LocalStagingStorage,
  requireLocalStaging,
} from "@/server/media/providers/local-staging-storage";
import { maxImageInputBytes } from "@/server/media/schemas";
export const runtime = "nodejs";
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const headers = {
    "cache-control": "private, no-store",
    "referrer-policy": "no-referrer",
  };
  try {
    requireLocalStaging();
  } catch {
    return new Response("Not found", { status: 404, headers });
  }
  try {
    const url = new URL(request.url),
      key = url.searchParams.get("key") ?? "",
      id = (await context.params).id;
    if (key.split("/")[1] !== id || !request.body) throw new Error();
    const proof = new Headers();
    for (const name of ["time", "nonce", "proof"])
      proof.set(
        "x-goody-guard-" + name,
        url.searchParams.get("x-goody-guard-" + name) ?? "",
      );
    const reader = request.body.getReader(),
      chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const c = await reader.read();
      if (c.done) break;
      size += c.value.byteLength;
      if (size > maxImageInputBytes) {
        await reader.cancel();
        throw new Error();
      }
      chunks.push(c.value);
    }
    await new LocalStagingStorage().put(
      key,
      new Uint8Array(Buffer.concat(chunks)),
      proof,
    );
    return Response.json({ ok: true }, { headers });
  } catch {
    return new Response("Upload denied", { status: 403, headers });
  }
}
