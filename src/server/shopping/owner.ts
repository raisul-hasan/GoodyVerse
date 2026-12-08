import "server-only";
import type { DatabaseClient, Prisma } from "../db/client";
import { readCustomerSession } from "../customer-auth/session";
import { customerCookieName } from "../customer-auth/policy";
import { newShoppingToken, readGuestToken, tokenHash } from "./cookies";
import { guestSeconds, conflictMessage, ShoppingError } from "./policy";
export type CustomerOwner = {
  kind: "customer";
  userId: string;
  sessionId: string;
  securityVersion: number;
};
export type GuestOwner = {
  kind: "guest";
  hash: string;
  token: string;
  fresh: boolean;
};
export type ShoppingOwner = CustomerOwner | GuestOwner;
export type CustomerResolver = (
  headers: Headers,
) => Promise<CustomerOwner | null>;

/** Retry only database-reported, rolled-back conflicts. Business/auth/version failures stay visible. */
export async function retryShoppingWrite<T>(
  work: () => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      const adapterConflict =
        error instanceof Error &&
        error.name === "DriverAdapterError" &&
        typeof error.cause === "object" &&
        error.cause !== null &&
        "kind" in error.cause &&
        error.cause.kind === "TransactionWriteConflict";
      const retryable =
        adapterConflict ||
        (error &&
          typeof error === "object" &&
          "code" in error &&
          ["P2034", "P2002"].includes(String(error.code)));
      if (!retryable || attempt >= 2) throw error;
      await new Promise<void>((resolve) =>
        setTimeout(resolve, 10 * (attempt + 1)),
      );
    }
  }
}
export async function currentCustomer(
  headers: Headers,
): Promise<CustomerOwner | null> {
  const { getCustomerServices } = await import("../customer-auth/service");
  const session = await readCustomerSession(
    headers,
    await getCustomerServices(),
  );
  return session
    ? {
        kind: "customer",
        userId: session.userId,
        sessionId: session.id,
        securityVersion: session.user.securityVersion,
      }
    : null;
}
export function ownerWhere(owner: ShoppingOwner) {
  return owner.kind === "customer"
    ? { userId: owner.userId }
    : { guestTokenHash: owner.hash };
}
export function activeWhere(owner: ShoppingOwner) {
  return {
    ...ownerWhere(owner),
    consumedAt: null,
    ...(owner.kind === "guest" ? { expiresAt: { gt: new Date() } } : {}),
  };
}
export async function resolveOwner(
  headers: Headers,
  database: DatabaseClient,
  resolver: CustomerResolver = currentCustomer,
): Promise<ShoppingOwner> {
  if (
    (headers.get("cookie") ?? "")
      .split(";")
      .some((part) => part.trim().startsWith(customerCookieName + "="))
  ) {
    const owner = await resolver(headers);
    if (!owner)
      throw new ShoppingError(
        "Sign in again, or sign out before starting a new guest list.",
        401,
      );
    return owner;
  }
  const token = readGuestToken(headers);
  if (token) {
    const hash = tokenHash("guest", token);
    const existing = await database.cart.findFirst({
      where: {
        guestTokenHash: hash,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (existing) return { kind: "guest", hash, token, fresh: false };
  }
  const fresh = newShoppingToken();
  return {
    kind: "guest",
    token: fresh,
    hash: tokenHash("guest", fresh),
    fresh: true,
  };
}
export async function assertOwner(
  transaction: Prisma.TransactionClient,
  owner: ShoppingOwner,
) {
  if (owner.kind !== "customer") return;
  const session = await transaction.session.findUnique({
    where: { id: owner.sessionId },
    include: { user: true },
  });
  if (
    !session ||
    session.userId !== owner.userId ||
    session.expiresAt.getTime() <= Date.now() ||
    session.user.role !== "customer" ||
    session.user.status !== "active" ||
    !session.user.emailVerified ||
    !session.user.emailVerifiedAt ||
    session.user.securityVersion !== owner.securityVersion
  )
    throw new ShoppingError("Sign in again to use your account list.", 401);
}
export async function ensurePair(
  transaction: Prisma.TransactionClient,
  owner: ShoppingOwner,
) {
  await assertOwner(transaction, owner);
  const where = ownerWhere(owner);
  const data =
    owner.kind === "customer"
      ? { userId: owner.userId }
      : {
          guestTokenHash: owner.hash,
          expiresAt: new Date(Date.now() + guestSeconds * 1000),
        };
  const cart = await transaction.cart.upsert({
    where,
    create: data,
    update: {},
  });
  const wishlist = await transaction.wishlist.upsert({
    where,
    create: data,
    update: {},
  });
  if (
    cart.consumedAt ||
    wishlist.consumedAt ||
    (cart.expiresAt && cart.expiresAt.getTime() <= Date.now()) ||
    (wishlist.expiresAt && wishlist.expiresAt.getTime() <= Date.now())
  )
    throw new ShoppingError(conflictMessage, 409);
  return { cart, wishlist };
}
export async function claimCart(
  transaction: Prisma.TransactionClient,
  owner: ShoppingOwner,
  id: string,
  version: number,
) {
  const changed = await transaction.cart.updateMany({
    where: { id, version, ...activeWhere(owner) },
    data: { version: { increment: 1 } },
  });
  if (changed.count !== 1) throw new ShoppingError(conflictMessage, 409);
}
export async function claimWishlist(
  transaction: Prisma.TransactionClient,
  owner: ShoppingOwner,
  id: string,
  version: number,
) {
  const changed = await transaction.wishlist.updateMany({
    where: { id, version, ...activeWhere(owner) },
    data: { version: { increment: 1 } },
  });
  if (changed.count !== 1) throw new ShoppingError(conflictMessage, 409);
}
