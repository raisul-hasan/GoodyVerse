import { z } from "zod";

export const guardRequestSchema = z.strictObject({
  pathname: z
    .string()
    .max(2048)
    .regex(/^\/(?!\/)[^\s?#\\]*$/),
  method: z.enum(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]),
  headers: z
    .record(z.string(), z.string().max(8192))
    .refine((headers) =>
      Object.keys(headers).every((name) =>
        [
          "cookie",
          "origin",
          "sec-fetch-site",
          "x-goody-verse-client-ip",
          "x-goody-verse-client-time",
          "x-goody-verse-client-nonce",
          "x-goody-verse-client-proof",
        ].includes(name),
      ),
    ),
});
export const guardDecisionSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("allow") }),
  z.strictObject({
    kind: z.literal("not-found"),
    page: z.boolean().optional(),
  }),
  z.strictObject({ kind: z.literal("unavailable") }),
  z.strictObject({
    kind: z.literal("redirect"),
    location: z.enum([
      "/sign-in",
      "/sign-in/admin",
      "/sign-in/admin/enroll",
      "/sign-in/admin/two-factor",
    ]),
  }),
]);
export type GuardDecision = z.infer<typeof guardDecisionSchema>;
export const maximumGuardBytes = 16384;
const encoder = new TextEncoder();
function decodeKey(value: string) {
  if (!/^[A-Za-z0-9+/]{43}=$/.test(value))
    throw new Error("Invalid internal boundary key.");
  const bytes = Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  if (bytes.length !== 32 || btoa(String.fromCharCode(...bytes)) !== value)
    throw new Error("Invalid internal boundary key.");
  return bytes;
}
async function keyFor(value: string) {
  return crypto.subtle.importKey(
    "raw",
    decodeKey(value),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}
export async function signGuardBody(
  body: string,
  key: string,
  now = Date.now(),
) {
  if (encoder.encode(body).byteLength > maximumGuardBytes)
    throw new Error("Internal request is too large.");
  const time = String(now),
    nonce = crypto.randomUUID();
  const bytes = await crypto.subtle.sign(
    "HMAC",
    await keyFor(key),
    encoder.encode("guard:v1:" + time + ":" + nonce + ":" + body),
  );
  return {
    "x-goody-guard-time": time,
    "x-goody-guard-nonce": nonce,
    "x-goody-guard-proof": Array.from(new Uint8Array(bytes), (part) =>
      part.toString(16).padStart(2, "0"),
    ).join(""),
  };
}
export async function verifyGuardBody(
  body: string,
  headers: Headers,
  key: string,
  now = Date.now(),
) {
  const time = headers.get("x-goody-guard-time") ?? "",
    nonce = headers.get("x-goody-guard-nonce") ?? "";
  const proof = headers.get("x-goody-guard-proof") ?? "";
  if (
    encoder.encode(body).byteLength > maximumGuardBytes ||
    !/^\d{13}$/.test(time) ||
    Math.abs(Number(time) - now) > 30000 ||
    !z.uuid().safeParse(nonce).success ||
    !/^[a-f0-9]{64}$/.test(proof)
  )
    return false;
  try {
    return await crypto.subtle.verify(
      "HMAC",
      await keyFor(key),
      Uint8Array.from(proof.match(/../g)!, (part) => parseInt(part, 16)),
      encoder.encode("guard:v1:" + time + ":" + nonce + ":" + body),
    );
  } catch {
    return false;
  }
}
