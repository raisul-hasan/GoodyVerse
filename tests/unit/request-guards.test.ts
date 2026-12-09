import { randomBytes } from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";
import type { Context } from "@netlify/edge-functions";
import boundary from "../../netlify/edge-functions/request-boundary";
import scheduledCleanup from "../../netlify/functions/media-quarantine-cleanup";
import { verifiedClientAddress } from "../../src/server/security/origin";
import { NextRequest } from "next/server";
import { proxy } from "../../src/proxy";
import * as catalogConfiguration from "../../src/config/catalog-release";
import {
  catalogFixtureEnvironment,
  catalogFixtureTarget,
} from "../helpers/catalog-deployment";
const validateFixtureEnvironment =
  catalogConfiguration.validateHostedEnvironment;
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
import {
  guardRequestSchema,
  guardDecisionSchema,
  signGuardBody,
  verifyGuardBody,
} from "../../src/server/http/guard-protocol";
import { POST } from "../../src/app/api/internal/request-guard/route";
import {
  getEnvironment,
  getAuthConfiguration,
} from "../../src/server/config/env";
import {
  hostedDeployment,
  productionDatabaseUrl,
} from "../../src/server/config/deployment";
import { evaluateRequestGuards } from "../../src/server/http/request-guards";
vi.mock("../../src/server/http/request-guards", () => ({
  evaluateRequestGuards: vi.fn(async () => ({ kind: "allow" })),
}));
describe("authenticated bounded Node guard bridge", () => {
  it("completes navigation through the real signed Node POST with HTTP metadata in both runtimes and HTTPS destinations", async () => {
    useHostedFixture();
    const key = randomBytes(32).toString("base64");
    const input: Record<string, string | undefined> = {
      ...catalogFixtureEnvironment(),
      HOST_REQUEST_GUARD_KEY: key,
    };
    for (const name of [
      "BETTER_AUTH_SECRET",
      "ADMIN_2FA_ENCRYPTION_KEY",
      "RECOVERY_CODE_PEPPER",
      "RATE_LIMIT_PEPPER",
    ])
      input[name] = randomBytes(32).toString("base64");
    input.URL = catalogFixtureTarget.appOrigin.replace("https:", "http:");
    for (const [name, value] of Object.entries(input)) vi.stubEnv(name, value);
    vi.stubGlobal("Netlify", {
      context: { site: { id: catalogFixtureTarget.siteId, url: input.URL } },
      env: { get: (name: string) => input[name] },
    });
    const fetcher = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toBe(
        catalogFixtureTarget.appOrigin + "/api/internal/request-guard",
      );
      return POST(new Request(url, init));
    });
    vi.stubGlobal("fetch", fetcher);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const path of [
      "/shop",
      "/category",
      "/collections",
      "/product/fixture",
      "/admin",
    ]) {
      vi.mocked(evaluateRequestGuards).mockImplementationOnce(
        async (request) => {
          expect(request.pathname).toBe(path);
          expect(getEnvironment().APP_ENV).toBe("production");
          expect(getAuthConfiguration().BETTER_AUTH_URL).toBe(
            catalogFixtureTarget.appOrigin,
          );
          expect(hostedDeployment()).toEqual(catalogFixtureTarget);
          expect(
            productionDatabaseUrl(
              `postgresql://goody_verse_runtime.${catalogFixtureTarget.supabaseProjectId}:synthetic-fixture@${catalogFixtureTarget.poolerHost}:6543/postgres`,
            ).hostname,
          ).toBe(catalogFixtureTarget.poolerHost);
          return path === "/admin"
            ? { kind: "redirect", location: "/sign-in/admin" }
            : { kind: "allow" };
        },
      );
      const response = await proxy(
        new NextRequest(catalogFixtureTarget.appOrigin + path),
      );
      expect(response.status).toBe(path === "/admin" ? 307 : 200);
      if (path === "/admin")
        expect(response.headers.get("location")).toBe(
          catalogFixtureTarget.appOrigin + "/sign-in/admin",
        );
      expect(response.headers.get("x-goody-verse-config-error")).toBeNull();
    }
    expect(fetcher).toHaveBeenCalledTimes(5);
    expect(log).not.toHaveBeenCalled();
    expect(getAuthConfiguration().BETTER_AUTH_URL.startsWith("https://")).toBe(
      true,
    );
  });
  function useHostedFixture() {
    for (const [name, value] of Object.entries(catalogFixtureEnvironment()))
      vi.stubEnv(name, value);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TEST_STORAGE_MODE", undefined);
    vi.stubEnv("SITE_ID", catalogFixtureTarget.siteId);
    vi.stubEnv("URL", catalogFixtureTarget.appOrigin);
    vi.stubEnv("HOST_REQUEST_GUARD_KEY", randomBytes(32).toString("base64"));
    return vi
      .spyOn(catalogConfiguration, "validateHostedEnvironment")
      .mockImplementation((input) =>
        validateFixtureEnvironment(input, catalogFixtureTarget),
      );
  }
  it.each([
    ["BETTER_AUTH_URL", undefined, "GV-CFG-04-MISSING"],
    ["URL", "https://other.netlify.app", "GV-CFG-07-MISMATCH"],
    ["SUPABASE_URL", "private-unit-marker\n<script>", "GV-CFG-09-MISMATCH"],
    ["TEST_STORAGE_MODE", "fake", "GV-CFG-20-FORBIDDEN"],
    ["DATABASE_CA_CERT_BASE64", "private-unit-marker\n", "GV-CFG-21-INVALID"],
  ] as const)(
    "returns a private 503 reference for invalid %s before calling the Node guard",
    async (name, value, reference) => {
      useHostedFixture();
      vi.stubEnv(name, value);
      vi.stubEnv("BETTER_AUTH_SECRET", "private-unit-marker-do-not-log");
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const fetcher = vi.fn();
      vi.stubGlobal("fetch", fetcher);
      for (const path of [
        "/",
        "/admin/products",
        "/api/internal/request-guard",
      ]) {
        const response = await proxy(
          new NextRequest(catalogFixtureTarget.appOrigin + path),
        );
        const body = await response.text();
        expect(response.status).toBe(503);
        expect(response.headers.get("x-goody-verse-config-error")).toBe(
          reference,
        );
        expect(body).toBe(
          `The shop is temporarily unavailable. Reference: ${reference}.${name === "URL" ? " Diagnostic: GV-URL-HOST." : ""}`,
        );
        expect(response.headers.get("x-goody-verse-config-detail")).toBe(
          name === "URL" ? "GV-URL-HOST" : null,
        );
        expect(response.headers.get("cache-control")).toBe(
          "private, no-store, max-age=0",
        );
        expect(response.headers.get("pragma")).toBe("no-cache");
        expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
        expect(response.headers.get("x-frame-options")).toBe("DENY");
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
        expect(response.headers.get("referrer-policy")).toBe("no-referrer");
        expect(response.headers.get("permissions-policy")).toBe(
          "camera=(), microphone=(), geolocation=()",
        );
        const policy = response.headers.get("content-security-policy");
        expect(policy).toContain("default-src 'self'");
        expect(policy).toMatch(
          /script-src 'self' 'nonce-[A-Za-z0-9+/]{22}==' 'strict-dynamic'/,
        );
        expect(policy).toContain("connect-src 'self';");
        expect(policy).not.toContain("unsafe-eval");
        expect(body + JSON.stringify([...response.headers])).not.toContain(
          "private-unit-marker",
        );
      }
      expect(fetcher).not.toHaveBeenCalled();
      expect(log.mock.calls).toEqual(
        Array.from({ length: 3 }, () => [
          `[catalog-configuration] ${reference}`,
        ]),
      );
    },
  );
  it.each([
    [
      catalogFixtureTarget.appOrigin.replace("https:", "http:") +
        "/private-unit-marker",
      "GV-URL-HTTP",
    ],
    [
      "https://private-unit-marker.netlify.app/?secret=synthetic",
      "GV-URL-HOST",
    ],
    [catalogFixtureTarget.appOrigin + "/private-unit-marker", "GV-URL-PATH"],
    [catalogFixtureTarget.appOrigin + ":443/", "GV-URL-PORT"],
  ])(
    "exposes only a fixed detail for rejected trusted Edge URL metadata (%s)",
    async (url, detail) => {
      useHostedFixture();
      const input: Record<string, string | undefined> =
        catalogFixtureEnvironment();
      vi.stubGlobal("Netlify", {
        context: { site: { id: catalogFixtureTarget.siteId, url } },
        env: { get: (name: string) => input[name] },
      });
      const fetcher = vi.fn();
      vi.stubGlobal("fetch", fetcher);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = await proxy(
        new NextRequest(catalogFixtureTarget.appOrigin + "/admin"),
      );
      expect(response.status).toBe(503);
      expect(response.headers.get("x-goody-verse-config-error")).toBe(
        "GV-CFG-07-MISMATCH",
      );
      expect(response.headers.get("x-goody-verse-config-detail")).toBe(detail);
      expect(await response.text()).toBe(
        `The shop is temporarily unavailable. Reference: GV-CFG-07-MISMATCH. Diagnostic: ${detail}.`,
      );
      expect(response.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0",
      );
      expect(response.headers.get("content-security-policy")).toContain(
        "default-src 'self'",
      );
      expect(
        JSON.stringify([...response.headers]) + JSON.stringify(log.mock.calls),
      ).not.toContain("private-unit-marker");
      expect(log.mock.calls).toEqual([
        ["[catalog-configuration] GV-CFG-07-MISMATCH"],
      ]);
      expect(fetcher).not.toHaveBeenCalled();
    },
  );
  it("preserves normal routing and security for valid hosted configuration", async () => {
    useHostedFixture();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetcher = vi.fn<typeof fetch>(async () =>
      Response.json({ kind: "allow" }),
    );
    vi.stubGlobal("fetch", fetcher);
    const response = await proxy(
      new NextRequest(catalogFixtureTarget.appOrigin + "/shop"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-goody-verse-config-error")).toBeNull();
    expect(response.headers.get("content-security-policy")).toContain(
      "'strict-dynamic'",
    );
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toEqual(
      new URL("/api/internal/request-guard", catalogFixtureTarget.appOrigin),
    );
    const closed = await proxy(
      new NextRequest(catalogFixtureTarget.appOrigin + "/checkout"),
    );
    expect(closed.status).toBe(404);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });
  it("does not reclassify unexpected exceptions as configuration errors", async () => {
    const validator = useHostedFixture();
    const unexpected = new Error("unexpected-unit-error");
    validator.mockImplementation(() => {
      throw unexpected;
    });
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await expect(
      proxy(new NextRequest(catalogFixtureTarget.appOrigin)),
    ).rejects.toBe(unexpected);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("uses HTTP site metadata only as identity while keeping Edge configuration, CSP and the signed guard on HTTPS", async () => {
    useHostedFixture();
    const key = randomBytes(32).toString("base64");
    const input: Record<string, string | undefined> = {
      ...catalogFixtureEnvironment(),
      HOST_REQUEST_GUARD_KEY: key,
    };
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("BETTER_AUTH_URL", "https://stale.invalid");
    vi.stubEnv("HOST_REQUEST_GUARD_KEY", "wrong-node-key");
    vi.stubGlobal("Netlify", {
      context: {
        site: {
          id: catalogFixtureTarget.siteId,
          url: catalogFixtureTarget.appOrigin.replace("https:", "http:") + "/",
        },
      },
      env: { get: (name: string) => input[name] },
    });
    const fetcher = vi.fn<typeof fetch>(async (_url, init) => {
      expect(
        await verifyGuardBody(
          String(init?.body),
          new Headers(init?.headers),
          key,
        ),
      ).toBe(true);
      return Response.json({ kind: "allow" });
    });
    vi.stubGlobal("fetch", fetcher);
    const response = await proxy(
      new NextRequest(catalogFixtureTarget.appOrigin + "/admin"),
    );
    expect(response.status).toBe(200);
    expect(fetcher.mock.calls[0]?.[0]).toEqual(
      new URL("/api/internal/request-guard", catalogFixtureTarget.appOrigin),
    );
    expect(response.headers.get("content-security-policy")).toContain(
      input.SUPABASE_URL +
        "/storage/v1/object/upload/sign/goody-verse-quarantine/",
    );
    expect(response.headers.get("content-security-policy")).not.toContain(
      "stale.invalid",
    );
  });
  it("denies missing Edge APP_ENV and API failures before application routing", async () => {
    useHostedFixture();
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const input: Record<string, string | undefined> = {
      ...catalogFixtureEnvironment(),
      APP_ENV: undefined,
    };
    vi.stubGlobal("Netlify", {
      context: {
        site: {
          id: catalogFixtureTarget.siteId,
          url: catalogFixtureTarget.appOrigin + "/",
        },
      },
      env: { get: (name: string) => input[name] },
    });
    const missing = await proxy(
      new NextRequest(catalogFixtureTarget.appOrigin),
    );
    expect(missing.status).toBe(503);
    expect(missing.headers.get("x-goody-verse-config-error")).toBe(
      "GV-CFG-01-MISSING",
    );
    vi.stubGlobal("Netlify", {
      env: {
        get: () => {
          throw Error("private-unit-marker");
        },
      },
    });
    const broken = await proxy(new NextRequest(catalogFixtureTarget.appOrigin));
    expect(broken.status).toBe(503);
    expect(broken.headers.get("x-goody-verse-config-error")).toBe(
      "GV-CFG-22-UNAVAILABLE",
    );
    expect(await broken.text()).not.toContain("private-unit-marker");
    expect(JSON.stringify(log.mock.calls)).not.toContain("private-unit-marker");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([
    [null, "GV-CFG-06-MISSING"],
    [
      { id: "wrong-site", url: catalogFixtureTarget.appOrigin },
      "GV-CFG-06-MISMATCH",
    ],
    [
      {
        id: catalogFixtureTarget.siteId,
        url: "https://private-unit-marker.invalid/?token=synthetic",
      },
      "GV-CFG-07-MISMATCH",
    ],
  ] as const)(
    "denies unavailable or mismatched trusted Edge context before guard dispatch (%s)",
    async (site, reference) => {
      useHostedFixture();
      const input: Record<string, string | undefined> =
        catalogFixtureEnvironment();
      vi.stubGlobal("Netlify", {
        context: site === null ? null : { site },
        env: { get: (name: string) => input[name] },
      });
      const fetcher = vi.fn();
      vi.stubGlobal("fetch", fetcher);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const response = await proxy(
        new NextRequest(catalogFixtureTarget.appOrigin + "/admin", {
          headers: {
            "x-forwarded-host": new URL(catalogFixtureTarget.appOrigin).host,
          },
        }),
      );
      expect(response.status).toBe(503);
      expect(response.headers.get("x-goody-verse-config-error")).toBe(
        reference,
      );
      expect(response.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0",
      );
      expect(fetcher).not.toHaveBeenCalled();
      expect(await response.text()).not.toContain("private-unit-marker");
      expect(JSON.stringify(log.mock.calls)).not.toContain(
        "private-unit-marker",
      );
    },
  );
  it("forwards the same fresh security nonce and policy to a rendered not-found page", async () => {
    vi.stubEnv("APP_ENV", "local");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LAUNCH_MODE", "development");
    vi.stubEnv("BETTER_AUTH_URL", "https://127.0.0.1:3100");
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "https://127.0.0.1:3100");
    vi.stubEnv("HOST_REQUEST_GUARD_KEY", randomBytes(32).toString("base64"));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ kind: "not-found", page: true })),
    );
    const response = await proxy(
      new NextRequest("http://127.0.0.1:3101/nonexistent-catalog-page"),
    );
    const policy = response.headers.get("content-security-policy");
    const nonce = response.headers.get("x-middleware-request-x-nonce");
    expect(response.status).toBe(404);
    expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(policy).toContain(`'nonce-${nonce}'`);
    expect(
      response.headers.get("x-middleware-request-content-security-policy"),
    ).toBe(policy);
  });
  it("replaces spoofed forwarding/proof headers with the provider's trusted IP signature", async () => {
    const secret = randomBytes(32).toString("base64");
    vi.stubGlobal("Netlify", { env: { get: () => secret } });
    const next = vi.fn(async (request: Request) => {
      expect(request.headers.get("x-forwarded-for")).toBeNull();
      expect(request.headers.get("forwarded")).toBeNull();
      expect(
        verifiedClientAddress(request, Buffer.from(secret, "base64")),
      ).toBe("203.0.113.5");
      return new Response("ok");
    });
    const context = { ip: "203.0.113.5", next } as unknown as Context;
    const response = await boundary(
      new Request("https://fixture.invalid/admin", {
        headers: {
          "x-forwarded-for": "10.0.0.1",
          forwarded: "for=10.0.0.1",
          "x-goody-verse-client-ip": "10.0.0.1",
          "x-goody-verse-client-proof": "forged",
        },
      }),
      context,
    );
    expect(response.status).toBe(200);
    expect(next).toHaveBeenCalledTimes(1);
    vi.stubGlobal("Netlify", { env: { get: () => "bad-key" } });
    expect(
      (await boundary(new Request("https://fixture.invalid/"), context)).status,
    ).toBe(503);
    expect(next).toHaveBeenCalledTimes(1);
  });
  it("keeps scheduled cleanup inert by default and rejects unpublished contexts before any relay", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const context = {
        site: { id: "fixture" },
        deploy: { context: "deploy-preview", published: false },
      },
      request = new Request(
        "https://fixture.invalid/.netlify/functions/media-quarantine-cleanup",
      );
    vi.stubEnv("MEDIA_QUARANTINE_CLEANUP_ENABLED", "false");
    await scheduledCleanup(request, context);
    expect(fetcher).not.toHaveBeenCalled();
    vi.stubEnv("MEDIA_QUARANTINE_CLEANUP_ENABLED", "true");
    await expect(scheduledCleanup(request, context)).rejects.toThrow(
      "unavailable",
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
  const key = randomBytes(32).toString("base64"),
    body = JSON.stringify({ pathname: "/admin", method: "GET", headers: {} });
  it("binds the signature to the entire body and rejects stale/future/wrong-key requests", async () => {
    const now = Date.now(),
      headers = new Headers(await signGuardBody(body, key, now));
    expect(await verifyGuardBody(body, headers, key, now)).toBe(true);
    for (const candidate of [body + " ", body.replace("admin", "account")])
      expect(await verifyGuardBody(candidate, headers, key, now)).toBe(false);
    expect(
      await verifyGuardBody(
        body,
        headers,
        randomBytes(32).toString("base64"),
        now,
      ),
    ).toBe(false);
    expect(await verifyGuardBody(body, headers, key, now + 30001)).toBe(false);
    expect(await verifyGuardBody(body, headers, key, now - 30001)).toBe(false);
  });
  it("denies malformed keys/proofs and excessive bodies", async () => {
    expect(await verifyGuardBody(body, new Headers(), key)).toBe(false);
    await expect(signGuardBody("x".repeat(16385), key)).rejects.toThrow();
    await expect(signGuardBody(body, "not-a-key")).rejects.toThrow();
  });
  it("accepts only small relative route decisions and selected request headers", () => {
    expect(guardRequestSchema.safeParse(JSON.parse(body)).success).toBe(true);
    for (const pathname of [
      "//evil.example",
      "https://evil.example",
      "/admin?token=secret",
      "/admin\\bypass",
    ])
      expect(
        guardRequestSchema.safeParse({ pathname, method: "GET", headers: {} })
          .success,
      ).toBe(false);
    expect(
      guardRequestSchema.safeParse({
        pathname: "/admin",
        method: "GET",
        headers: { "x-role": "admin" },
      }).success,
    ).toBe(false);
    expect(
      guardDecisionSchema.safeParse({
        kind: "redirect",
        location: "https://evil.example",
      }).success,
    ).toBe(false);
  });
  it("rejects direct public calls before evaluating any session", async () => {
    const response = await POST(
      new Request("https://test.invalid/api/internal/request-guard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      }),
    );
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
});
