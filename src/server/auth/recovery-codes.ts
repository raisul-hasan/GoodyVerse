import "server-only";
import { randomBytes } from "node:crypto";
import { equalDigest, keyedDigest } from "../security/crypto";

/** Returned once to the owner over the private enrollment response; persist digests only. */
export function generateRecoveryCodes(): string[] {
  return Array.from({ length: 10 }, () =>
    randomBytes(20).toString("hex").match(/.{8}/g)!.join("-"),
  );
}

export function recoveryCodeDigest(
  code: string,
  userId: string,
  pepper: Uint8Array,
): string | null {
  const normalized = code.trim().replaceAll("-", "").toLowerCase();
  if (!/^[\da-f]{40}$/.test(normalized)) return null;
  return keyedDigest(`recovery:${userId}:${normalized}`, pepper);
}

export function matchesRecoveryCode(
  code: string,
  digest: string,
  userId: string,
  pepper: Uint8Array,
): boolean {
  const candidate = recoveryCodeDigest(code, userId, pepper);
  return candidate !== null && equalDigest(candidate, digest);
}
