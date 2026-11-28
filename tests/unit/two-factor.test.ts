import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "../../src/server/security/crypto";
import {
  generateRecoveryCodes,
  matchesRecoveryCode,
  recoveryCodeDigest,
} from "../../src/server/auth/recovery-codes";
import {
  createTotpEnrollment,
  verifyTotpCode,
} from "../../src/server/auth/two-factor";

const referenceSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

describe("authenticator verification", () => {
  it.each([
    [59, "287082"],
    [1_111_111_109, "081804"],
    [1_111_111_111, "050471"],
    [1_234_567_890, "005924"],
  ])(
    "matches RFC 6238 SHA1 vectors truncated to six digits",
    (seconds, code) => {
      expect(
        verifyTotpCode({
          secret: referenceSecret,
          code: String(code),
          lastCounter: null,
          now: Number(seconds) * 1_000,
        }),
      ).toBe(Math.floor(Number(seconds) / 30));
    },
  );
  it("rejects reused counters, expired, invalid and malformed codes", () => {
    for (const lastCounter of [-1, NaN, 0.5]) {
      expect(
        verifyTotpCode({
          secret: referenceSecret,
          code: "287082",
          lastCounter,
          now: 59_000,
        }),
      ).toBeNull();
    }
    expect(
      verifyTotpCode({
        secret: referenceSecret,
        code: "287082",
        lastCounter: 1,
        now: 59_000,
      }),
    ).toBeNull();
    expect(
      verifyTotpCode({
        secret: referenceSecret,
        code: "287082",
        lastCounter: null,
        now: 180_000,
      }),
    ).toBeNull();
    expect(
      verifyTotpCode({
        secret: referenceSecret,
        code: "not-code",
        lastCounter: null,
        now: 59_000,
      }),
    ).toBeNull();
    expect(
      verifyTotpCode({
        secret: referenceSecret,
        code: "287082",
        lastCounter: null,
        now: NaN,
      }),
    ).toBeNull();
  });
  it("generates distinct secrets and a local enrollment URI", () => {
    const first = createTotpEnrollment("owner@example.invalid");
    const second = createTotpEnrollment("owner@example.invalid");
    expect(first.secret).not.toBe(second.secret);
    expect(first.uri).toMatch(/^otpauth:\/\/totp\//);
  });
});

describe("protected enrollment and recovery values", () => {
  it("authenticates ciphertext and binds it to its owner", () => {
    const key = randomBytes(32);
    const sealed = encryptSecret(referenceSecret, key, "user:first");
    expect(sealed).not.toContain(referenceSecret);
    expect(decryptSecret(sealed, key, "user:first")).toBe(referenceSecret);
    expect(encryptSecret(referenceSecret, key, "user:first")).not.toBe(sealed);
    expect(() => decryptSecret(sealed, key, "user:second")).toThrow();
    expect(() =>
      decryptSecret(sealed, randomBytes(32), "user:first"),
    ).toThrow();
    expect(() => decryptSecret(`${sealed}bad`, key, "user:first")).toThrow();
    expect(() =>
      encryptSecret("value", randomBytes(16), "user:first"),
    ).toThrow();
  });
  it("produces distinct high-entropy recovery codes and owner-scoped one-way digests", () => {
    const codes = generateRecoveryCodes();
    const pepper = randomBytes(32);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes)
      expect(code).toMatch(/^(?:[a-f\d]{8}-){4}[a-f\d]{8}$/);
    const digest = recoveryCodeDigest(codes[0], "first", pepper);
    expect(digest).toMatch(/^[a-f\d]{64}$/);
    expect(digest).not.toContain(codes[0].replaceAll("-", ""));
    expect(
      matchesRecoveryCode(codes[0].toUpperCase(), digest!, "first", pepper),
    ).toBe(true);
    expect(matchesRecoveryCode(codes[0], digest!, "second", pepper)).toBe(
      false,
    );
    expect(matchesRecoveryCode(codes[1], digest!, "first", pepper)).toBe(false);
    expect(matchesRecoveryCode("malformed", digest!, "first", pepper)).toBe(
      false,
    );
  });
});
