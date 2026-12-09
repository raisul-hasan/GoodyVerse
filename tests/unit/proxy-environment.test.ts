import { afterEach, describe, expect, it, vi } from "vitest";
import { readProxyEnvironment } from "../../src/config/proxy-environment";
import {
  HostedCatalogConfigurationError,
  validateHostedEnvironment,
} from "../../src/config/catalog-release";
import {
  catalogFixtureEnvironment,
  catalogFixtureTarget,
} from "../helpers/catalog-deployment";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("explicit proxy runtime environment", () => {
  function hosted(input: Readonly<Record<string, string | undefined>>) {
    vi.stubGlobal("Netlify", { env: { get: (name: string) => input[name] } });
    vi.stubEnv("SITE_ID", undefined);
    vi.stubEnv("URL", undefined);
  }
  it("uses only the allowlisted local Node inputs when the host API is absent", () => {
    vi.stubGlobal("Netlify", undefined);
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("HOST_REQUEST_GUARD_KEY", "private-unit-fixture");
    vi.stubEnv("UNRELATED_PRIVATE_SETTING", "unrelated-unit-fixture");
    const snapshot = readProxyEnvironment();
    expect(snapshot.hosted).toBe(false);
    expect(snapshot.values.APP_ENV).toBe("local");
    expect(
      snapshot.values.HOST_REQUEST_GUARD_KEY === "private-unit-fixture",
    ).toBe(true);
    expect(Object.hasOwn(snapshot.values, "UNRELATED_PRIVATE_SETTING")).toBe(
      false,
    );
    expect(Object.isFrozen(snapshot.values)).toBe(true);
  });
  it("validates Edge API application keys independently of absent or stale Node application keys", () => {
    const input = catalogFixtureEnvironment();
    hosted(input);
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", undefined);
    vi.stubEnv("SUPABASE_URL", "https://stale.invalid");
    const snapshot = readProxyEnvironment();
    expect(snapshot.hosted).toBe(true);
    expect(
      validateHostedEnvironment(snapshot.values, catalogFixtureTarget),
    ).toEqual(catalogFixtureTarget);
    expect(process.env.APP_ENV).toBe("local");
    expect(process.env.NEXT_PUBLIC_BASE_URL).toBeUndefined();
    expect(process.env.SUPABASE_URL).toBe("https://stale.invalid");
  });
  it.each([
    ["APP_ENV", "GV-CFG-01-MISSING"],
    ["NEXT_PUBLIC_BASE_URL", "GV-CFG-03-MISSING"],
    ["SUPABASE_URL", "GV-CFG-09-MISSING"],
    ["DATABASE_CA_CERT_BASE64", "GV-CFG-21-MISSING"],
  ])("does not mask a missing Edge %s with a Node value", (name, reference) => {
    const input = { ...catalogFixtureEnvironment(), [name]: undefined };
    hosted(input);
    vi.stubEnv(name, "node-fallback-must-not-be-used");
    const snapshot = readProxyEnvironment();
    expect(snapshot.values[name]).toBeUndefined();
    expect(() =>
      validateHostedEnvironment(snapshot.values, catalogFixtureTarget),
    ).toThrow(expect.objectContaining({ reference }));
  });
  it("retains mismatched provider identity denials from either namespace", () => {
    hosted({
      ...catalogFixtureEnvironment(),
      SITE_ID: "wrong-host",
      URL: catalogFixtureTarget.appOrigin,
    });
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-06-MISMATCH" }));
    hosted(catalogFixtureEnvironment());
    vi.stubEnv("URL", "https://wrong-host.netlify.app");
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-07-MISMATCH" }));
  });
  it("rejects conflicting provider identities instead of masking either namespace", () => {
    hosted({ ...catalogFixtureEnvironment(), SITE_ID: "conflicting-provider" });
    vi.stubEnv("SITE_ID", catalogFixtureTarget.siteId);
    expect(() => readProxyEnvironment()).toThrow(
      expect.objectContaining({ reference: "GV-CFG-06-MISMATCH" }),
    );
  });
  it("never forwards a provider exception payload or silently falls back when its API throws", () => {
    vi.stubGlobal("Netlify", {
      env: {
        get: () => {
          throw new Error("private-unit-marker-do-not-log");
        },
      },
    });
    let caught: unknown;
    try {
      readProxyEnvironment();
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(HostedCatalogConfigurationError);
    if (!(caught instanceof HostedCatalogConfigurationError))
      throw Error("Expected fixed reader denial.");
    expect(caught.reference).toBe("GV-CFG-22-UNAVAILABLE");
    expect(caught.cause).toBeUndefined();
    expect(
      caught.message + caught.stack + JSON.stringify(caught),
    ).not.toContain("private-unit-marker");
  });
});
