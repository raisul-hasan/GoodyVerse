import { z } from "zod";
const capabilitySchema = z.strictObject({
  ok: z.literal(true),
  upload: z.strictObject({
    id: z.uuid(),
    url: z.url(),
    expiresAt: z.iso.datetime(),
  }),
});
async function jsonPost(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
  });
  const result: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ error: z.string().max(250) }).safeParse(result);
    throw new Error(
      error.success ? error.data.error : "The image upload could not complete.",
    );
  }
  return result;
}
/** The only capability sent to the browser is one private write URL, never a storage service key. */
export async function uploadAdminImage(image: File, metadata: unknown) {
  if (process.env.NEXT_PUBLIC_UPLOAD_TRANSPORT !== "signed") {
    const body = new FormData();
    body.set("image", image);
    body.set("metadata", JSON.stringify(metadata));
    return fetch("/api/admin/media", {
      method: "POST",
      body,
      credentials: "same-origin",
      cache: "no-store",
    });
  }
  const prepared = capabilitySchema.parse(
    await jsonPost("/api/admin/media/prepare", {
      requestKey: crypto.randomUUID(),
      metadata,
      declaredType: image.type,
      declaredBytes: image.size,
    }),
  );
  const url = new URL(prepared.upload.url);
  const local =
    url.origin === window.location.origin &&
    /^\/api\/admin\/media\/staging\/[a-f0-9-]{36}$/.test(url.pathname);
  const cloud =
    url.protocol === "https:" &&
    /^[a-z]{20}\.supabase\.co$/.test(url.hostname) &&
    !url.port &&
    /^\/storage\/v1\/object\/upload\/sign\/goody-verse-quarantine\/quarantine\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(
      url.pathname,
    );
  if (
    (!local && !cloud) ||
    url.username ||
    url.password ||
    url.hash ||
    new Date(prepared.upload.expiresAt).getTime() <= Date.now()
  )
    throw new Error(
      "The private upload could not be verified. Reload the media library.",
    );
  const response = await fetch(url, {
    method: "PUT",
    headers: { "content-type": image.type, "x-upsert": "false" },
    body: image,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
  });
  await response.body?.cancel();
  if (!response.ok)
    throw new Error("The image transfer did not complete. Start a new upload.");
  const result = await jsonPost("/api/admin/media/complete", {
    id: prepared.upload.id,
  });
  return Response.json(result);
}
