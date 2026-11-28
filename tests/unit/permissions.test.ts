import { describe, expect, it } from "vitest";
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
