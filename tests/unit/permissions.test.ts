import { describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { keyedDigest } from "../../src/server/security/crypto";
import {
  assertSameOrigin,
  verifiedClientAddress,
  readBoundedJson,
} from "../../src/server/security/origin";
import {
  adminActions,
  canPerformAdminAction,
  type AdminAccessContext,
} from "../../src/server/auth/permissions";

const now = Date.UTC(2026, 10, 28);
function authorized(): AdminAccessContext {
  return {
    user: {
      id: "owner",
      role: "admin",
      status: "active",
      twoFactorEnabled: true,
      securityVersion: 2,
    },
    session: {
      id: "current-session",
      userId: "owner",
      expiresAt: new Date(now + 60_000),
    },
    assurance: {
      sessionId: "current-session",
      userId: "owner",
      securityVersion: 2,
      verifiedAt: new Date(now - 1_000),
      expiresAt: new Date(now + 60_000),
    },
  };
}

describe("exact admin action permission matrix", () => {
  it.each(adminActions)(
    "requires active admin and a bound current-session second factor for %s",
    (action) => {
      const context = authorized();
      expect(canPerformAdminAction(context, action, now)).toBe(true);
      expect(
        canPerformAdminAction({ ...context, user: null }, action, now),
      ).toBe(false);
      for (const role of ["customer", "staff"] as const)
        expect(
          canPerformAdminAction(
            { ...context, user: { ...context.user!, role } },
            action,
            now,
          ),
        ).toBe(false);
      for (const status of ["blocked", "deleted"] as const)
        expect(
          canPerformAdminAction(
            { ...context, user: { ...context.user!, status } },
            action,
            now,
          ),
        ).toBe(false);
      expect(
        canPerformAdminAction(
          { ...context, user: { ...context.user!, twoFactorEnabled: false } },
          action,
          now,
        ),
      ).toBe(false);
      expect(
        canPerformAdminAction({ ...context, session: null }, action, now),
      ).toBe(false);
      expect(
        canPerformAdminAction({ ...context, assurance: null }, action, now),
      ).toBe(false);
    },
  );
  it("denies forged, stale, future-dated or mismatched session assurance", () => {
    const context = authorized();
    const changes = [
      { sessionId: "other-session" },
      { userId: "other-user" },
      { securityVersion: 1 },
      { verifiedAt: new Date(now + 1) },
      { expiresAt: new Date(now) },
      { expiresAt: new Date(NaN) },
    ];
    for (const change of changes)
      expect(
        canPerformAdminAction(
          { ...context, assurance: { ...context.assurance!, ...change } },
          "catalog.publish",
          now,
        ),
      ).toBe(false);
    expect(
      canPerformAdminAction(
        {
          ...context,
          session: { ...context.session!, expiresAt: new Date(now) },
        },
        "catalog.publish",
        now,
      ),
    ).toBe(false);
    expect(canPerformAdminAction(context, "unlisted.action", now)).toBe(false);
  });
});

describe("origin and local proxy trust boundaries", () => {
  const origin = "https://127.0.0.1:3000";
  it("denies missing, cross-site, suffix-spoofed and opaque origins", () => {
    for (const value of [
      undefined,
      "null",
      "https://127.0.0.1:3000.untrusted.invalid",
      "https://untrusted.invalid",
    ]) {
      expect(() =>
        assertSameOrigin(
          new Request(`${origin}/api/auth`, {
            headers: value ? { origin: value } : {},
          }),
          origin,
        ),
      ).toThrow();
    }
    expect(() =>
      assertSameOrigin(
        new Request(`${origin}/api/auth`, {
          headers: { origin, "sec-fetch-site": "cross-site" },
        }),
        origin,
      ),
    ).toThrow();
    expect(() =>
      assertSameOrigin(
        new Request(`${origin}/api/auth`, {
          headers: { origin, "sec-fetch-site": "same-origin" },
        }),
        origin,
      ),
    ).not.toThrow();
  });
  it("trusts only a fresh signed socket address and ignores arbitrary forwarded IPs", () => {
    const pepper = randomBytes(32);
    const time = Date.now();
    const nonce = randomUUID();
    const ip = "127.0.0.1";
    const headers = {
      "x-goody-verse-client-ip": ip,
      "x-goody-verse-client-time": String(time),
      "x-goody-verse-client-nonce": nonce,
      "x-goody-verse-client-proof": keyedDigest(
        `proxy-ip:v1:${ip}:${time}:${nonce}`,
        pepper,
      ),
      "x-forwarded-for": "203.0.113.1",
    };
    expect(
      verifiedClientAddress(new Request(origin, { headers }), pepper, time),
    ).toBe(ip);
    expect(() =>
      verifiedClientAddress(
        new Request(origin, { headers }),
        pepper,
        time + 30001,
      ),
    ).toThrow();
    expect(() =>
      verifiedClientAddress(
        new Request(origin, {
          headers: { ...headers, "x-goody-verse-client-ip": "203.0.113.1" },
        }),
        pepper,
        time,
      ),
    ).toThrow();
    expect(() =>
      verifiedClientAddress(
        new Request(origin, { headers: { "x-forwarded-for": ip } }),
        pepper,
        time,
      ),
    ).toThrow();
  });
  it("bounds actual body bytes rather than trusting a supplied content length", async () => {
    const headers = {
      "content-type": "application/json",
      "content-length": "1",
    };
    await expect(
      readBoundedJson(
        new Request(origin, {
          method: "POST",
          headers,
          body: "x".repeat(5000),
        }),
      ),
    ).rejects.toThrow("too large");
    await expect(
      readBoundedJson(
        new Request(origin, {
          method: "POST",
          headers,
          body: "malformed-private-json",
        }),
      ),
    ).rejects.toThrow("could not be read");
    expect(
      await readBoundedJson(
        new Request(origin, {
          method: "POST",
          headers,
          body: JSON.stringify({ code: "123456" }),
        }),
      ),
    ).toEqual({ code: "123456" });
  });
});
