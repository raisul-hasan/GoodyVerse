import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

function requireKey(key: Uint8Array): void {
  if (key.byteLength !== 32)
    throw new Error("Invalid security key configuration.");
}

export function encryptSecret(
  value: string,
  key: Uint8Array,
  context: string,
): string {
  requireKey(key);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptSecret(
  value: string,
  key: Uint8Array,
  context: string,
): string {
  requireKey(key);
  try {
    const [version, ivText, tagText, bodyText, extra] = value.split(".");
    if (
      version !== "v1" ||
      !ivText ||
      !tagText ||
      bodyText === undefined ||
      extra !== undefined
    )
      throw new Error();
    const iv = Buffer.from(ivText, "base64url");
    const tag = Buffer.from(tagText, "base64url");
    if (iv.length !== 12 || tag.length !== 16) throw new Error();
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(Buffer.from(bodyText, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error("Unable to read the protected security value.");
  }
}

export function keyedDigest(value: string, key: Uint8Array): string {
  requireKey(key);
  return createHmac("sha256", key).update(value, "utf8").digest("hex");
}

export function equalDigest(first: string, second: string): boolean {
  if (!/^[\da-f]{64}$/.test(first) || !/^[\da-f]{64}$/.test(second))
    return false;
  return timingSafeEqual(Buffer.from(first, "hex"), Buffer.from(second, "hex"));
}
