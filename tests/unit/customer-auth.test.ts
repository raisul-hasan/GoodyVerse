import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseCustomerConfiguration } from "../../src/server/config/env-schema";
import {
  registerSchema,
  resetPasswordSchema,
  customerSignInSchema,
} from "../../src/server/customer-auth/schemas";
import { proofIdentifier } from "../../src/server/customer-auth/tokens";
import { customerCookieName } from "../../src/server/customer-auth/policy";
import { sessionCookieName } from "../../src/server/auth/auth";

export function customerTestConfiguration() {
  return parseCustomerConfiguration({
    APP_ENV: "local",
    CUSTOMER_AUTH_ENABLED: "true",
    AUTH_EMAIL_MODE: "preview",
    BETTER_AUTH_URL: "https://127.0.0.1:3000",
    CUSTOMER_AUTH_SECRET: randomBytes(32).toString("base64"),
    AUTH_EMAIL_PREVIEW_KEY: randomBytes(32).toString("base64"),
    RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
  });
}
describe("customer boundaries", () => {
  it("normalizes emails and refuses privileged fields, redirects and short passwords", () => {
    const input = {
      name: "Customer",
      email: " CUSTOMER@TEST.INVALID ",
      password: "test-password-123",
    };
    expect(registerSchema.parse(input).email).toBe("customer@test.invalid");
    for (const extra of [
      { role: "admin" },
      { emailVerified: true },
      { userId: "forged" },
      { callbackURL: "https://untrusted.invalid" },
    ])
      expect(registerSchema.safeParse({ ...input, ...extra }).success).toBe(
        false,
      );
    expect(
      registerSchema.safeParse({ ...input, password: "eight888" }).success,
    ).toBe(false);
    expect(
      customerSignInSchema.parse({
        email: input.email,
        password: input.password,
      }).rememberMe,
    ).toBe(false);
  });
  it("requires explicit local preview with independent valid keys", () => {
    const configuration = customerTestConfiguration();
    for (const patch of [
      { APP_ENV: "production" },
      { APP_ENV: "staging" },
      { AUTH_EMAIL_MODE: "disabled" },
      { CUSTOMER_AUTH_ENABLED: "false" },
      { CUSTOMER_AUTH_SECRET: "bad" },
      { BETTER_AUTH_URL: "https://example.com" },
    ])
      expect(() =>
        parseCustomerConfiguration({ ...configuration, ...patch }),
      ).toThrow();
    expect(new Set([customerCookieName, sessionCookieName]).size).toBe(2);
  });
  it("binds opaque proofs to purpose and the independent key without storing raw proof", () => {
    const configuration = customerTestConfiguration();
    const token = randomBytes(32).toString("base64url");
    const identifier = proofIdentifier("verify", token, configuration);
    expect(identifier.includes(token)).toBe(false);
    expect(identifier === proofIdentifier("reset", token, configuration)).toBe(
      false,
    );
    expect(
      identifier ===
        proofIdentifier("verify", token, customerTestConfiguration()),
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "bad",
        password: "test-password-123",
      }).success,
    ).toBe(false);
  });
});
