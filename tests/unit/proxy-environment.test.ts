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
  function hosted(
    input: Readonly<Record<string, string | undefined>>,
    site: { id?: string; url?: string } | null = {
      id: catalogFixtureTarget.siteId,
      url: catalogFixtureTarget.appOrigin + "/",
    },
  ) {
    vi.stubGlobal("Netlify", {
      context: site === null ? null : { site },
      env: { get: (name: string) => input[name] },
    });
    vi.stubEnv("SITE_ID", undefined);
    vi.stubEnv("URL", undefined);
  }
  it.each(["", "/"])(
    "validates trusted plain HTTP provider metadata without changing HTTPS app URLs (%s)",
    (suffix) => {
      hosted(catalogFixtureEnvironment(), {
        id: catalogFixtureTarget.siteId,
        url: catalogFixtureTarget.appOrigin.replace("https:", "http:") + suffix,
      });
      const snapshot = readProxyEnvironment();
      expect(snapshot.values.URL).toBe(
        catalogFixtureTarget.appOrigin.replace("https:", "http:") + suffix,
      );
      expect(snapshot.values.BETTER_AUTH_URL).toBe(
        catalogFixtureTarget.appOrigin,
      );
      expect(snapshot.values.NEXT_PUBLIC_BASE_URL).toBe(
        catalogFixtureTarget.appOrigin,
      );
      expect(
        validateHostedEnvironment(snapshot.values, catalogFixtureTarget),
      ).toEqual(catalogFixtureTarget);
      expect(Netlify.context?.site.url).toBe(
        catalogFixtureTarget.appOrigin.replace("https:", "http:") + suffix,
      );
      expect(Object.isFrozen(snapshot.values)).toBe(true);
    },
  );
  it.each([
    "http://wrong-site.netlify.app",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + ":80/",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + ":443/",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/private",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/%2e",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") +
      "/?query=private",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/?",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/#private",
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/#",
    catalogFixtureTarget.appOrigin.replace(
      "https://",
      "http://user:synthetic@",
    ),
    catalogFixtureTarget.appOrigin.replace("https:", "http:") + "\n",
    catalogFixtureTarget.appOrigin.replace("https:", "HTTP:"),
    "http://private.invalid/",
  ])("keeps unsafe HTTP metadata rejected (%s)", (url) => {
    hosted(catalogFixtureEnvironment(), {
      id: catalogFixtureTarget.siteId,
      url,
    });
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-07-MISMATCH" }));
  });
  it("retains site-ID and application HTTPS checks with supported HTTP metadata", () => {
    const url = catalogFixtureTarget.appOrigin.replace("https:", "http:");
    hosted(catalogFixtureEnvironment(), { id: "wrong-site", url });
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-06-MISMATCH" }));
    for (const name of ["NEXT_PUBLIC_BASE_URL", "BETTER_AUTH_URL"]) {
      hosted(
        { ...catalogFixtureEnvironment(), [name]: url },
        { id: catalogFixtureTarget.siteId, url },
      );
      expect(() =>
        validateHostedEnvironment(
          readProxyEnvironment().values,
          catalogFixtureTarget,
        ),
      ).toThrow(
        expect.objectContaining({
          reference:
            name === "NEXT_PUBLIC_BASE_URL"
              ? "GV-CFG-03-MISMATCH"
              : "GV-CFG-04-MISMATCH",
        }),
      );
    }
    vi.stubGlobal("Netlify", undefined);
    for (const [name, value] of Object.entries(catalogFixtureEnvironment()))
      vi.stubEnv(name, value);
    vi.stubEnv("URL", url);
    expect(
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toEqual(catalogFixtureTarget);
  });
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
  it("retains the reserved Node provider identity checks outside Edge", () => {
    vi.stubGlobal("Netlify", undefined);
    for (const [name, value] of Object.entries(catalogFixtureEnvironment()))
      vi.stubEnv(name, value);
    vi.stubEnv("SITE_ID", "wrong-host");
    vi.stubEnv("URL", undefined);
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-06-MISMATCH" }));
    vi.stubEnv("SITE_ID", undefined);
    vi.stubEnv("URL", "https://wrong-host.netlify.app");
    expect(() =>
      validateHostedEnvironment(
        readProxyEnvironment().values,
        catalogFixtureTarget,
      ),
    ).toThrow(expect.objectContaining({ reference: "GV-CFG-07-MISMATCH" }));
  });
  it("uses trusted Edge context while ignoring unrelated shim/app variables with reserved names", () => {
    hosted({
      ...catalogFixtureEnvironment(),
      SITE_ID: "misleading-app-id",
      URL: "https://app-variable.invalid",
    });
    vi.stubEnv("SITE_ID", "misleading-shim-id");
    vi.stubEnv("URL", "https://internal-shim.invalid");
    const getter = vi.spyOn(Netlify.env, "get");
    const snapshot = readProxyEnvironment();
    expect(snapshot.values.SITE_ID).toBe(catalogFixtureTarget.siteId);
    expect(snapshot.values.URL).toBe(catalogFixtureTarget.appOrigin + "/");
    expect(
      validateHostedEnvironment(snapshot.values, catalogFixtureTarget),
    ).toEqual(catalogFixtureTarget);
    expect(getter).not.toHaveBeenCalledWith("SITE_ID");
    expect(getter).not.toHaveBeenCalledWith("URL");
  });
  it.each([
    [null, "GV-CFG-06-MISSING"],
    [{ url: catalogFixtureTarget.appOrigin }, "GV-CFG-06-MISSING"],
    [{ id: catalogFixtureTarget.siteId }, "GV-CFG-07-MISSING"],
    [
      { id: "wrong-site", url: catalogFixtureTarget.appOrigin },
      "GV-CFG-06-MISMATCH",
    ],
    [
      {
        id: catalogFixtureTarget.siteId,
        url: "https://wrong-site.netlify.app",
      },
      "GV-CFG-07-MISMATCH",
    ],
  ] as const)(
    "requires correct trusted Edge site context (%s)",
    (site, reference) => {
      hosted(catalogFixtureEnvironment(), site);
      vi.stubEnv("SITE_ID", catalogFixtureTarget.siteId);
      vi.stubEnv("URL", catalogFixtureTarget.appOrigin);
      expect(() =>
        validateHostedEnvironment(
          readProxyEnvironment().values,
          catalogFixtureTarget,
        ),
      ).toThrow(expect.objectContaining({ reference }));
    },
  );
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
