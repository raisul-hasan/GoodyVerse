import type { Context, Config } from "@netlify/edge-functions";

/** Context.ip is provider metadata; incoming forwarding/proof headers are never authority. */
export default async function boundary(request: Request, context: Context) {
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (
      name.startsWith("x-goody-verse-client-") ||
      name === "forwarded" ||
      name.startsWith("x-forwarded-")
    )
      headers.delete(name);
  }
  try {
    const secret = Netlify.env.get("RATE_LIMIT_PEPPER") ?? "";
    if (!/^[A-Za-z0-9+/]{43}=$/.test(secret) || !context.ip) throw new Error();
    const key = Uint8Array.from(atob(secret), (c) => c.charCodeAt(0));
    if (key.length !== 32 || btoa(String.fromCharCode(...key)) !== secret)
      throw new Error();
    const time = String(Date.now()),
      nonce = crypto.randomUUID();
    const signingKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign(
      "HMAC",
      signingKey,
      new TextEncoder().encode(`proxy-ip:v1:${context.ip}:${time}:${nonce}`),
    );
    headers.set("x-goody-verse-client-ip", context.ip);
    headers.set("x-goody-verse-client-time", time);
    headers.set("x-goody-verse-client-nonce", nonce);
    headers.set(
      "x-goody-verse-client-proof",
      Array.from(new Uint8Array(signature), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join(""),
    );
    return context.next(new Request(request, { headers }));
  } catch {
    return new Response("Service temporarily unavailable.", {
      status: 503,
      headers: { "cache-control": "no-store" },
    });
  }
}
export const config: Config = {
  path: "/*",
  excludedPath: ["/_next/static/*", "/_next/image*", "/favicon.ico"],
  onError: "fail",
};
