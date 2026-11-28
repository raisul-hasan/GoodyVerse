import "server-only";
import { Secret, TOTP } from "otpauth";
import { brand } from "../../config/brand";

const period = 30;
function authenticator(secret: string, label: string) {
  return new TOTP({
    issuer: brand.name,
    label,
    algorithm: "SHA1",
    digits: 6,
    period,
    secret: Secret.fromBase32(secret),
  });
}

export function createTotpEnrollment(label: string): {
  secret: string;
  uri: string;
} {
  const secret = new Secret({ size: 20 }).base32;
  return { secret, uri: authenticator(secret, label).toString() };
}

/** Caller must atomically compare-and-set the returned counter before granting assurance. */
export function verifyTotpCode(input: {
  secret: string;
  code: string;
  lastCounter: number | null;
  now: number;
}): number | null {
  if (
    !/^\d{6}$/.test(input.code) ||
    !Number.isSafeInteger(input.now) ||
    input.now < 0
  )
    return null;
  if (
    input.lastCounter !== null &&
    (!Number.isSafeInteger(input.lastCounter) || input.lastCounter < 0)
  )
    return null;
  try {
    const delta = authenticator(input.secret, "admin").validate({
      token: input.code,
      timestamp: input.now,
      window: 1,
    });
    if (delta === null) return null;
    const counter = Math.floor(input.now / (period * 1_000)) + delta;
    if (
      counter < 0 ||
      (input.lastCounter !== null && counter <= input.lastCounter)
    )
      return null;
    return counter;
  } catch {
    return null;
  }
}
