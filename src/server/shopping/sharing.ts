import "server-only";
import type { DatabaseClient } from "../db/client";
import {
  ensurePair,
  claimCart,
  claimWishlist,
  assertOwner,
  retryShoppingWrite,
  type ShoppingOwner,
} from "./owner";
import { newShoppingToken, tokenHash } from "./cookies";
import { shareSeconds, ShoppingError, sharedUnavailable } from "./policy";
import { shoppingProducts } from "./cart";
import { shareSchema, sharedReadSchema } from "./schemas";
export async function changeSharing(
  database: DatabaseClient,
  owner: ShoppingOwner,
  action: "share-create" | "share-revoke",
  raw: unknown,
  origin: string,
) {
  const input = shareSchema.parse(raw);
  return retryShoppingWrite(() =>
    database.$transaction(
      async (transaction) => {
        const pair = await ensurePair(transaction, owner);
        await claimCart(transaction, owner, pair.cart.id, pair.cart.version);
        await claimWishlist(
          transaction,
          owner,
          pair.wishlist.id,
          input.expectedVersion,
        );
        const token = action === "share-create" ? newShoppingToken() : null;
        const expiry = token
          ? new Date(
              Math.min(
                Date.now() + shareSeconds * 1000,
                pair.wishlist.expiresAt?.getTime() ?? Infinity,
              ),
            )
          : null;
        await transaction.wishlist.update({
          where: { id: pair.wishlist.id },
          data: {
            shareTokenHash: token ? tokenHash("share", token) : null,
            shareExpiresAt: expiry,
          },
        });
        await assertOwner(transaction, owner);
        await transaction.auditLog.create({
          data: {
            actorId: owner.kind === "customer" ? owner.userId : null,
            action: `shopping.${action}`,
            entity: "wishlist",
            entityId: pair.wishlist.id,
          },
        });
        return token
          ? `${new URL(origin).origin}/favorites/shared#${token}`
          : null;
      },
      { isolationLevel: "Serializable", timeout: 20000 },
    ),
  );
}
export async function readSharedFavorites(
  database: DatabaseClient,
  raw: unknown,
) {
  const parsed = sharedReadSchema.safeParse(raw);
  if (!parsed.success) throw new ShoppingError(sharedUnavailable, 404);
  const wishlist = await database.wishlist.findFirst({
    where: {
      shareTokenHash: tokenHash("share", parsed.data.token),
      shareExpiresAt: { gt: new Date() },
      consumedAt: null,
      OR: [{ userId: { not: null } }, { expiresAt: { gt: new Date() } }],
    },
    select: {
      userId: true,
      user: {
        select: {
          role: true,
          status: true,
          emailVerified: true,
          emailVerifiedAt: true,
        },
      },
      items: { orderBy: { createdAt: "asc" }, select: { productId: true } },
    },
  });
  if (
    !wishlist ||
    (wishlist.userId &&
      (!wishlist.user ||
        wishlist.user.role !== "customer" ||
        wishlist.user.status !== "active" ||
        !wishlist.user.emailVerified ||
        !wishlist.user.emailVerifiedAt))
  )
    throw new ShoppingError(sharedUnavailable, 404);
  const products = await shoppingProducts(
    wishlist.items.map((item) => item.productId),
    database,
  );
  const byId = new Map(products.map((product) => [product.id, product]));
  return wishlist.items.flatMap((item) =>
    byId.has(item.productId) ? [byId.get(item.productId)!] : [],
  );
}
