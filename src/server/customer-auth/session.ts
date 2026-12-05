import "server-only";
import type { DatabaseClient } from "../db/client";
import type { CustomerAuth } from "./auth";
import { customerCookieName } from "./policy";

export async function readCustomerSession(
  headers: Headers,
  services: { database: DatabaseClient; auth: CustomerAuth },
) {
  const cookie = headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(customerCookieName + "="))
    .join("; ");
  if (!cookie) return null;
  const signed = await services.auth.api.getSession({
    headers: new Headers({ cookie }),
    query: { disableCookieCache: true, disableRefresh: true },
  });
  if (!signed) return null;
  const session = await services.database.session.findUnique({
    where: { id: signed.session.id },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          emailVerifiedAt: true,
          role: true,
          status: true,
          securityVersion: true,
        },
      },
    },
  });
  if (
    !session ||
    session.userId !== signed.user.id ||
    session.expiresAt.getTime() <= Date.now() ||
    session.user.role !== "customer" ||
    session.user.status !== "active" ||
    !session.user.emailVerified ||
    !session.user.emailVerifiedAt
  )
    return null;
  return session;
}
