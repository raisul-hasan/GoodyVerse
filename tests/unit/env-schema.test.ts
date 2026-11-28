import { describe, expect, it } from "vitest";
import { parseEnvironment } from "../../src/server/config/env-schema";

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
    });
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
