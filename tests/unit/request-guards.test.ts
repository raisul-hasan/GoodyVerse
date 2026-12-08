import { randomBytes } from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";
import type { Context } from "@netlify/edge-functions";
import boundary from "../../netlify/edge-functions/request-boundary";
import scheduledCleanup from "../../netlify/functions/media-quarantine-cleanup";
import { verifiedClientAddress } from "../../src/server/security/origin";
import { NextRequest } from "next/server";
import { proxy } from "../../src/proxy";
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
vi.mock("../../src/server/http/request-guards", () => ({
  evaluateRequestGuards: vi.fn(async () => ({ kind: "allow" })),
}));
describe("authenticated bounded Node guard bridge", () => {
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
