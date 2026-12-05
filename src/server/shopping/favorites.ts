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
import { shoppingProducts } from "./cart";
import { favoriteSchema, removeFavoriteSchema } from "./schemas";
import { ShoppingError } from "./policy";
export async function mutateFavorites(
  database: DatabaseClient,
  owner: ShoppingOwner,
  action: "favorite-save" | "favorite-remove",
  raw: unknown,
) {
  const input =
    action === "favorite-save"
      ? favoriteSchema.parse(raw)
      : removeFavoriteSchema.parse(raw);
  await retryShoppingWrite(() =>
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
        if (action === "favorite-remove") {
          await transaction.wishlistItem.deleteMany({
            where: { wishlistId: pair.wishlist.id, productId: input.productId },
          });
        } else {
          const favorite = favoriteSchema.parse(input);
          const product = (
            await shoppingProducts([favorite.productId], transaction)
          )[0];
          if (
            !product ||
            (favorite.variantId !== null &&
              !product.variants.some(
                (option) => option.id === favorite.variantId,
              ))
          )
            throw new ShoppingError(
              "Choose a current published product and option.",
            );
          const existing = await transaction.wishlistItem.findUnique({
            where: {
              wishlistId_productId: {
                wishlistId: pair.wishlist.id,
                productId: input.productId,
              },
            },
          });
          if (
            !existing &&
            (await transaction.wishlistItem.count({
              where: { wishlistId: pair.wishlist.id },
            })) >= 200
          )
            throw new ShoppingError(
              "Your favorites list has reached its limit.",
            );
          await transaction.wishlistItem.upsert({
            where: {
              wishlistId_productId: {
                wishlistId: pair.wishlist.id,
                productId: input.productId,
              },
            },
            create: {
              wishlistId: pair.wishlist.id,
              productId: input.productId,
              variantId: favorite.variantId,
            },
            update: { variantId: favorite.variantId },
          });
        }
        await assertOwner(transaction, owner);
      },
      { isolationLevel: "Serializable", timeout: 20000 },
    ),
  );
}
