import "server-only";
import type { DatabaseClient } from "../db/client";
import { tokenHash } from "./cookies";
import {
  assertOwner,
  retryShoppingWrite,
  ensurePair,
  claimCart,
  claimWishlist,
  type CustomerOwner,
} from "./owner";
import { shoppingProducts, shoppingView } from "./cart";
import { ShoppingError } from "./policy";
export async function mergeGuestShopping(
  database: DatabaseClient,
  owner: CustomerOwner,
  token: string | null,
): Promise<"none" | "merged" | "pending"> {
  if (!token) return "none";
  try {
    return await retryShoppingWrite(() =>
      database.$transaction(
        async (transaction) => {
          await assertOwner(transaction, owner);
          const hash = tokenHash("guest", token);
          const [source, sourceWishlist] = await Promise.all([
            transaction.cart.findFirst({
              where: {
                guestTokenHash: hash,
                consumedAt: null,
                expiresAt: { gt: new Date() },
              },
              include: {
                items: {
                  include: { variant: { select: { productId: true } } },
                },
              },
            }),
            transaction.wishlist.findFirst({
              where: {
                guestTokenHash: hash,
                consumedAt: null,
                expiresAt: { gt: new Date() },
              },
              include: { items: true },
            }),
          ]);
          if (!source || !sourceWishlist) return "none";
          const target = await ensurePair(transaction, owner);
          const rows = [source, target.cart].sort((a, b) =>
            a.id.localeCompare(b.id),
          );
          for (const row of rows)
            await claimCart(
              transaction,
              row.id === source.id
                ? { kind: "guest", hash, token, fresh: false }
                : owner,
              row.id,
              row.version,
            );
          const lists = [sourceWishlist, target.wishlist].sort((a, b) =>
            a.id.localeCompare(b.id),
          );
          for (const list of lists)
            await claimWishlist(
              transaction,
              list.id === sourceWishlist.id
                ? { kind: "guest", hash, token, fresh: false }
                : owner,
              list.id,
              list.version,
            );
          const [items, favorites] = await Promise.all([
            transaction.cartItem.findMany({
              where: { cartId: target.cart.id },
              include: { variant: { select: { productId: true } } },
            }),
            transaction.wishlistItem.findMany({
              where: { wishlistId: target.wishlist.id },
            }),
          ]);
          if (
            new Set([...items, ...source.items].map((item) => item.variantId))
              .size > 100 ||
            new Set(
              [...favorites, ...sourceWishlist.items].map(
                (item) => item.productId,
              ),
            ).size > 200
          )
            throw new ShoppingError(
              "Your lists need review before merging. Make room and retry.",
              409,
            );
          const products = await shoppingProducts(
            [...items, ...source.items].map((item) => item.variant.productId),
            transaction,
          );
          const options = new Map(
            products.flatMap((product) =>
              product.variants.map((option) => [option.id, option] as const),
            ),
          );
          for (const item of source.items) {
            const current = items.find(
              (row) => row.variantId === item.variantId,
            );
            const option = options.get(item.variantId);
            const cap =
              option?.availability === "in_stock" && option.stock > 0
                ? Math.min(10, option.stock)
                : 10;
            const quantity = Math.min(
              cap,
              (current?.quantity ?? 0) + item.quantity,
            );
            await transaction.cartItem.upsert({
              where: {
                cartId_variantId: {
                  cartId: target.cart.id,
                  variantId: item.variantId,
                },
              },
              create: {
                cartId: target.cart.id,
                variantId: item.variantId,
                quantity,
                observedPricePoisha: item.observedPricePoisha,
              },
              update: { quantity },
            });
          }
          await transaction.wishlistItem.createMany({
            data: sourceWishlist.items
              .filter(
                (item) =>
                  !favorites.some(
                    (current) => current.productId === item.productId,
                  ),
              )
              .map((item) => ({
                wishlistId: target.wishlist.id,
                productId: item.productId,
                variantId: item.variantId,
              })),
          });
          await transaction.cart.update({
            where: { id: source.id },
            data: { consumedAt: new Date(), mergedIntoId: target.cart.id },
          });
          await transaction.wishlist.update({
            where: { id: sourceWishlist.id },
            data: {
              consumedAt: new Date(),
              mergedIntoId: target.wishlist.id,
              shareTokenHash: null,
              shareExpiresAt: null,
            },
          });
          await shoppingView(transaction, owner);
          await assertOwner(transaction, owner);
          await transaction.auditLog.create({
            data: {
              actorId: owner.userId,
              action: "shopping.merge",
              entity: "cart",
              entityId: target.cart.id,
              after: { sourceConsumed: true },
            },
          });
          return "merged" as const;
        },
        { isolationLevel: "Serializable", timeout: 20000 },
      ),
    );
  } catch (error) {
    if (error instanceof ShoppingError && error.status === 401) throw error;
    return "pending";
  }
}
