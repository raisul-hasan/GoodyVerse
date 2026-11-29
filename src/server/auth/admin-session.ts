import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { getAuth, sessionCookieName, type AuthProvider } from "./auth";
import {
  assertAdminAction,
  canPerformAdminAction,
  type AdminAccessContext,
  type AdminAction,
} from "./permissions";

export class AdminAccessError extends Error {
  constructor() {
    super("You do not have permission to perform this action.");
  }
}

export async function readPasswordSession(
  requestHeaders: Headers,
  options: { database?: DatabaseClient; auth?: AuthProvider } = {},
) {
  if (
    !requestHeaders
      .get("cookie")
      ?.split(";")
      .some((part) => part.trim().startsWith(`${sessionCookieName}=`))
  )
    return null;
  const database = options.database ?? getDatabase();
  const auth = options.auth ?? getAuth();
  const signed = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true, disableRefresh: true },
  });
  if (!signed || !z.uuid().safeParse(signed.session.id).success) return null;
  const session = await database.session.findUnique({
    where: { id: signed.session.id },
    include: {
      user: { include: { twoFactor: { select: { verifiedAt: true } } } },
      assurance: true,
    },
  });
  if (
    !session ||
    session.userId !== signed.user.id ||
    session.expiresAt.getTime() <= Date.now() ||
    session.user.role !== "admin" ||
    session.user.status !== "active"
  )
    return null;
  return session;
}

function accessContext(
  session: NonNullable<Awaited<ReturnType<typeof readPasswordSession>>>,
): AdminAccessContext {
  return { user: session.user, session, assurance: session.assurance };
}

export async function requireAdminPage(action: AdminAction) {
  // Framework navigation is needed only in a page request; domain/transaction guards remain independently executable.
  const { headers } = await import("next/headers");
  const { redirect } = await import("next/navigation");
  const session = await readPasswordSession(new Headers(await headers()));
  if (!session) return redirect("/sign-in/admin");
  if (!session.user.twoFactorEnabled || !session.user.twoFactor?.verifiedAt)
    redirect("/sign-in/admin/enroll");
  const context = accessContext(session);
  if (!canPerformAdminAction(context, action))
    redirect("/sign-in/admin/two-factor");
  return {
    user: session.user,
    session,
    assurance: session.assurance!,
    context,
  };
}

/** Recheck authoritative state inside every merchant-write transaction. */
export async function assertTransactionAdmin(
  transaction: Prisma.TransactionClient,
  sessionId: string,
  action: AdminAction,
) {
  if (!z.uuid().safeParse(sessionId).success) throw new AdminAccessError();
  const session = await transaction.session.findUnique({
    where: { id: sessionId },
    include: {
      user: { include: { twoFactor: { select: { verifiedAt: true } } } },
      assurance: true,
    },
  });
  if (!session || !session.user.twoFactor?.verifiedAt)
    throw new AdminAccessError();
  const context: AdminAccessContext = {
    user: session.user,
    session,
    assurance: session.assurance,
  };
  assertAdminAction(context, action);
  return {
    user: session.user,
    session,
    assurance: session.assurance!,
    context,
  };
}
