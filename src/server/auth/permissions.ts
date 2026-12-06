import "server-only";

export const adminActions = [
  "auth.preview-mail.read",
  "catalog.read",
  "catalog.create",
  "catalog.update",
  "catalog.preview",
  "catalog.publish",
  "catalog.archive",
  "taxonomy.read",
  "taxonomy.write",
  "taxonomy.publish",
  "collection.read",
  "collection.write",
  "collection.publish",
  "inventory.read",
  "inventory.adjust",
  "media.read",
  "media.upload",
  "media.update",
  "media.archive",
  "cms.read",
  "cms.write",
  "cms.preview",
  "cms.publish",
  "settings.read",
  "settings.write",
  "settings.publish",
  "audit.read",
  "commerce.read",
  "commerce.write",
  "commerce.publish",
  "delivery.read",
  "delivery.write",
  "delivery.publish",
  "orders.read",
  "orders.confirm",
  "orders.pack",
  "orders.ship",
  "orders.deliver",
  "orders.cancel",
  "orders.collect-cod",
] as const;
export type AdminAction = (typeof adminActions)[number];

export type AdminAccessContext = Readonly<{
  user: {
    id: string;
    role: "customer" | "staff" | "admin";
    status: "active" | "blocked" | "deleted";
    twoFactorEnabled: boolean;
    securityVersion: number;
  } | null;
  session: { id: string; userId: string; expiresAt: Date } | null;
  assurance: {
    sessionId: string;
    userId: string;
    securityVersion: number;
    verifiedAt: Date;
    expiresAt: Date;
  } | null;
}>;

/** Context must come from authoritative server DB reads, never request-body role flags. */
export function canPerformAdminAction(
  context: AdminAccessContext,
  action: string,
  now = Date.now(),
): boolean {
  const { user, session, assurance } = context;
  if (
    !(adminActions as readonly string[]).includes(action) ||
    !Number.isFinite(now)
  )
    return false;
  if (!user || !session || !assurance) return false;
  return (
    user.role === "admin" &&
    user.status === "active" &&
    user.twoFactorEnabled &&
    session.userId === user.id &&
    session.expiresAt.getTime() > now &&
    assurance.sessionId === session.id &&
    assurance.userId === user.id &&
    assurance.securityVersion === user.securityVersion &&
    assurance.verifiedAt.getTime() <= now &&
    assurance.expiresAt.getTime() > now
  );
}

export function assertAdminAction(
  context: AdminAccessContext,
  action: AdminAction,
  now = Date.now(),
): void {
  if (!canPerformAdminAction(context, action, now))
    throw new Error("You do not have permission to perform this action.");
}
