import "server-only";
import type { Prisma } from "../db/client";
import {
  currentCustomer,
  assertOwner,
  type CustomerOwner,
  type CustomerResolver,
} from "../shopping/owner";
import { customerCookieName } from "../customer-auth/policy";
import { readOrderToken } from "../checkout/cookies";
import { findGuestOrderSession } from "./guest";
import { CommerceError } from "../commerce/policy";
export type OrderAuthority =
  | { kind: "customer"; owner: CustomerOwner }
  | { kind: "guest"; sessionId: string; tokenDigest: string }
  | { kind: "none" };
export async function resolveOrderAuthority(
  headers: Headers,
  database: Prisma.TransactionClient,
  resolver: CustomerResolver = currentCustomer,
): Promise<OrderAuthority> {
  const hasCustomer = (headers.get("cookie") ?? "")
    .split(";")
    .some((v) => v.trim().startsWith(customerCookieName + "="));
  if (hasCustomer) {
    const owner = await resolver(headers);
    if (!owner)
      throw new CommerceError(
        "Sign in again, or sign out before continuing.",
        401,
      );
    await assertOwner(database, owner);
    return { kind: "customer", owner };
  }
  const guest = await findGuestOrderSession(database, readOrderToken(headers));
  return guest
    ? { kind: "guest", sessionId: guest.id, tokenDigest: guest.tokenDigest }
    : { kind: "none" };
}
export async function orderOwnerWhere(
  transaction: Prisma.TransactionClient,
  authority: OrderAuthority,
) {
  if (authority.kind === "customer") {
    await assertOwner(transaction, authority.owner);
    return { userId: authority.owner.userId };
  }
  if (authority.kind === "guest") {
    const active = await transaction.guestOrderSession.findFirst({
      where: {
        id: authority.sessionId,
        tokenDigest: authority.tokenDigest,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (active) return { guestSessionId: active.id, userId: null };
  }
  throw new CommerceError(
    "This order is unavailable in your current session.",
    404,
  );
}
