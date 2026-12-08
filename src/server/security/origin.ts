import "server-only";
import { isIP } from "node:net";
import { z } from "zod";
import { equalDigest, keyedDigest } from "./crypto";

export function assertSameOrigin(request: Request, baseURL: string): void {
  const expected = new URL(baseURL);
  const site = request.headers.get("sec-fetch-site");
  if (
    expected.protocol !== "https:" ||
    request.headers.get("origin") !== expected.origin ||
    (site !== null && site !== "same-origin")
  ) {
    throw new Error("Please reload this page and try again.");
  }
}

/** Only the owned TLS wrapper or provider Context.ip boundary signs addresses; forwarding headers are ignored. */
export function verifiedClientAddress(
  request: Request,
  pepper: Uint8Array,
  now = Date.now(),
): string {
  const address = request.headers.get("x-goody-verse-client-ip") ?? "";
  const time = request.headers.get("x-goody-verse-client-time") ?? "";
  const nonce = request.headers.get("x-goody-verse-client-nonce") ?? "";
  const proof = request.headers.get("x-goody-verse-client-proof") ?? "";
  if (
    !isIP(address) ||
    !/^\d{13}$/.test(time) ||
    Math.abs(Number(time) - now) > 30000 ||
    !z.uuid().safeParse(nonce).success ||
    !equalDigest(
      proof,
      keyedDigest(`proxy-ip:v1:${address}:${time}:${nonce}`, pepper),
    )
  ) {
    throw new Error("Open the secure shop page and try again.");
  }
  return address;
}

export async function readBoundedJson(
  request: Request,
  maximum = 4096,
): Promise<unknown> {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json") ||
    !request.body
  )
    throw new Error("This form could not be read. Please try again.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > maximum) {
      await reader.cancel();
      throw new Error("This form is too large.");
    }
    chunks.push(chunk.value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new Error("This form could not be read. Please try again.");
  }
}
