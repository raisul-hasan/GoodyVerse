import { describe, expect, it } from "vitest";
import {
  parseDatabaseUrl,
  parseAuthConfiguration,
  parseEnvironment,
} from "../../src/server/config/env-schema";

describe("application configuration", () => {
  it("allows only fixed build-cache targets rather than arbitrary paths", () => {
    expect(
      parseEnvironment({ APP_BUILD_TARGET: "components" }).APP_BUILD_TARGET,
    ).toBe("components");
    expect(() =>
      parseEnvironment({ APP_BUILD_TARGET: "../../outside" }),
    ).toThrow("APP_BUILD_TARGET");
  });
  it("starts locally without credentials for future providers", () => {
    expect(parseEnvironment({})).toMatchObject({
      APP_ENV: "local",
      PAYMENT_MODE: "sandbox",
      SMS_MODE: "sandbox",
      COURIER_MODE: "sandbox",
      CHECKOUT_ENABLED: "false",
    });
  });

  it("requires an explicit checkout switch without accepting truthy strings", () => {
    expect(
      parseEnvironment({ CHECKOUT_ENABLED: "true" }).CHECKOUT_ENABLED,
    ).toBe("true");
    expect(() => parseEnvironment({ CHECKOUT_ENABLED: "yes" })).toThrow(
      "CHECKOUT_ENABLED",
    );
  });

  it.each(["local", "staging", "production"])(
    "accepts the explicit %s application environment",
    (APP_ENV) => {
      expect(
        parseEnvironment({
          APP_ENV,
          NEXT_PUBLIC_BASE_URL: "https://shop.example.com",
        }).APP_ENV,
      ).toBe(APP_ENV);
    },
  );

  it.each(["staging", "production"])(
    "rejects an insecure public URL in %s",
    (APP_ENV) => {
      expect(() =>
        parseEnvironment({
          APP_ENV,
          NEXT_PUBLIC_BASE_URL: "http://shop.example.com",
        }),
      ).toThrow("NEXT_PUBLIC_BASE_URL");
    },
  );

  it.each(["PAYMENT_MODE", "SMS_MODE", "COURIER_MODE"])(
    "does not enable %s live integrations",
    (key) => {
      expect(() => parseEnvironment({ [key]: "live" })).toThrow(key);
    },
  );

  it("keeps application environment separate from NODE_ENV", () => {
    expect(
      parseEnvironment({
        APP_ENV: "staging",
        NODE_ENV: "production",
        NEXT_PUBLIC_BASE_URL: "https://shop.example.com",
      }).NODE_ENV,
    ).toBe("production");
    expect(() => parseEnvironment({ NODE_ENV: "staging" })).toThrow("NODE_ENV");
  });

  it.each([
    "file:///private",
    "https://user:password@shop.example.com",
    "not-a-url",
  ])("rejects unsafe or invalid base URL %s", (NEXT_PUBLIC_BASE_URL) => {
    expect(() => parseEnvironment({ NEXT_PUBLIC_BASE_URL })).toThrow(
      "NEXT_PUBLIC_BASE_URL",
    );
  });

  it("rejects an unknown application environment without exposing values", () => {
    const suppliedValue = "private-value-that-must-not-appear";
    try {
      parseEnvironment({ APP_ENV: suppliedValue, PAYMENT_MODE: suppliedValue });
      expect.unreachable("Invalid configuration must fail");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe(
        "Invalid application configuration: APP_ENV, PAYMENT_MODE",
      );
      expect((error as Error).message).not.toContain(suppliedValue);
    }
  });
});

describe("restricted runtime database targets", () => {
  const test =
    "postgresql://goody_verse_runtime:test-only-password@127.0.0.1:55432/goody_verse_test";
  const development =
    "postgresql://goody_verse_runtime.nsbxedrbzdqikjowbusp:test-only-password@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres";
  it("accepts only the dedicated runtime identity on the approved development project", () => {
    expect(parseDatabaseUrl(development).hostname).toBe(
      "aws-0-ap-southeast-1.pooler.supabase.com",
    );
    expect(parseDatabaseUrl(test, true).pathname).toBe("/goody_verse_test");
  });
  it.each([
    undefined,
    "invalid-private-connection",
    development.replace(
      "goody_verse_runtime.nsbxedrbzdqikjowbusp",
      "postgres.nsbxedrbzdqikjowbusp",
    ),
    development.replace("nsbxedrbzdqikjowbusp", "anotherproject"),
    development.replace(":5432/", ":6543/"),
    development + "?sslmode=no-verify",
    development + "#private",
    development.replace(":test-only-password@", "@"),
    test,
  ])(
    "denies unsafe development credentials without exposing the supplied connection",
    (value) => {
      let failure: unknown;
      try {
        parseDatabaseUrl(value);
      } catch (error) {
        failure = error;
      }
      expect(failure).toBeInstanceOf(Error);
      expect((failure as Error).message).not.toContain("test-only-password");
      expect((failure as Error).message).not.toContain(
        "invalid-private-connection",
      );
    },
  );
  it.each([
    test.replace("goody_verse_runtime:", "goody_verse_test_setup:"),
    test.replace("127.0.0.1", "external.example"),
    test.replace("/goody_verse_test", "/postgres"),
    test + "?options=unsafe",
    development,
  ])(
    "does not fall back to development/shared databases for tests",
    (value) => {
      expect(() => parseDatabaseUrl(value, true)).toThrow();
    },
  );
});

describe("private authentication configuration", () => {
  const key = Buffer.alloc(32, 7).toString("base64");
  const valid = {
    BETTER_AUTH_URL: "https://127.0.0.1:3000",
    BETTER_AUTH_SECRET: key,
    ADMIN_2FA_ENCRYPTION_KEY: key,
    RECOVERY_CODE_PEPPER: key,
    RATE_LIMIT_PEPPER: key,
  };
  it("requires HTTPS loopback origins and independent named key inputs", () => {
    expect(parseAuthConfiguration(valid).BETTER_AUTH_URL).toBe(
      valid.BETTER_AUTH_URL,
    );
    for (const url of [
      "http://127.0.0.1:3000",
      "https://external.invalid",
      "https://user@127.0.0.1:3000",
      "https://127.0.0.1:3000/path",
      "https://127.0.0.1:3000/?private=value",
    ])
      expect(() =>
        parseAuthConfiguration({ ...valid, BETTER_AUTH_URL: url }),
      ).toThrow("BETTER_AUTH_URL");
  });
  it("reports key names without exposing supplied secret values", () => {
    const candidate = "private-value-not-for-diagnostics";
    let failure: unknown;
    try {
      parseAuthConfiguration({ ...valid, ADMIN_2FA_ENCRYPTION_KEY: candidate });
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain("ADMIN_2FA_ENCRYPTION_KEY");
    expect((failure as Error).message.includes(candidate)).toBe(false);
  });
});
