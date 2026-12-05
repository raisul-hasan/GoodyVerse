import "server-only";
import type { DatabaseClient, Prisma } from "../db/client";
import { getPublishedProductsByIds } from "../catalog/public";
import { price } from "../pricing";
import {
  shoppingProductSchema,
  shoppingStateSchema,
  addSchema,
  updateSchema,
  removeSchema,
  bulkSchema,
  operationResultSchema,
  type ShoppingProduct,
} from "./schemas";
import {
  activeWhere,
  assertOwner,
  retryShoppingWrite,
  ensurePair,
  claimCart,
  type ShoppingOwner,
} from "./owner";
import { readGuestToken, tokenHash } from "./cookies";
import { conflictMessage, ShoppingError } from "./policy";
export async function shoppingProducts(
  ids: readonly string[],
  database: DatabaseClient | Prisma.TransactionClient,
): Promise<ShoppingProduct[]> {
  const unique = [...new Set(ids)];
  if (unique.length > 300) throw new ShoppingError("List is too large.");
  const products = (
    await Promise.all(
      [unique.slice(0, 200), unique.slice(200)]
        .filter((batch) => batch.length)
        .map((batch) => getPublishedProductsByIds(batch, database)),
    )
  ).flat();
  return products.map((product) => {
    const cover = product.images.find(
      (image) => image.variantId === null && image.isPrimary,
    );
    return shoppingProductSchema.parse({
      id: product.id,
      title: product.title,
      slug: product.slug,
      type: product.type,
      image: cover
        ? {
            id: cover.mediaAssetId,
            alt: cover.alt,
            width: cover.width,
            height: cover.height,
          }
        : null,
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        label:
          [variant.edition, variant.format, variant.color, variant.size]
            .filter(Boolean)
            .join(" · ") || variant.sku,
        stock: variant.stock,
        availability: variant.availability,
        effectivePricePoisha: variant.effectivePricePoisha,
        originalPricePoisha: variant.originalPricePoisha,
        discountPercent: variant.discountPercent,
      })),
    });
  });
}
export async function shoppingView(
  database: DatabaseClient | Prisma.TransactionClient,
  owner: ShoppingOwner,
  headers = new Headers(),
) {
  await assertOwner(database, owner);
  const [cart, wishlist] = await Promise.all([
    database.cart.findFirst({
      where: activeWhere(owner),
      include: {
        items: {
          orderBy: { createdAt: "asc" },
          include: { variant: { select: { productId: true } } },
        },
      },
    }),
    database.wishlist.findFirst({
      where: activeWhere(owner),
      include: { items: { orderBy: { createdAt: "asc" } } },
    }),
  ]);
  const products = await shoppingProducts(
    [
      ...(cart?.items.map((item) => item.variant.productId) ?? []),
      ...(wishlist?.items.map((item) => item.productId) ?? []),
    ],
    database,
  );
  const productMap = new Map(products.map((product) => [product.id, product]));
  const cartRows = (cart?.items ?? []).map((item) => {
    const product = productMap.get(item.variant.productId) ?? null;
    const variant =
      product?.variants.find((option) => option.id === item.variantId) ?? null;
    return { item, product: variant ? product : null, variant };
  });
  const quote = price({
    kind: "cart",
    lines: cartRows.map(({ item, variant }) => ({
      variantId: item.variantId,
      quantity: item.quantity,
      observedPricePoisha: item.observedPricePoisha,
      unitPricePoisha: variant?.effectivePricePoisha ?? null,
      stock: variant?.stock ?? 0,
      availability: variant?.availability ?? null,
    })),
  });
  const guest = readGuestToken(headers);
  const source =
    owner.kind === "customer" && guest
      ? await database.cart.findFirst({
          where: {
            guestTokenHash: tokenHash("guest", guest),
            consumedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { items: { select: { id: true }, take: 1 } },
        })
      : null;
  const guestWishlist =
    owner.kind === "customer" && guest
      ? await database.wishlist.findFirst({
          where: {
            guestTokenHash: tokenHash("guest", guest),
            consumedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { items: { select: { id: true }, take: 1 } },
        })
      : null;
  const recentMerge =
    owner.kind === "customer"
      ? await database.auditLog.findFirst({
          where: {
            actorId: owner.userId,
            action: "shopping.merge",
            createdAt: { gt: new Date(Date.now() - 60_000) },
          },
          orderBy: { createdAt: "desc" },
          select: { after: true },
        })
      : null;
  return shoppingStateSchema.parse({
    cartVersion: cart?.version ?? 0,
    wishlistVersion: wishlist?.version ?? 0,
    units: quote.units,
    subtotalPoisha: quote.subtotalPoisha,
    cart: cartRows.map(({ item, product, variant }, index) => ({
      quantity: item.quantity,
      product,
      variant,
      ...quote.lines[index],
    })),
    favorites: (wishlist?.items ?? []).map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      product: productMap.get(item.productId) ?? null,
    })),
    shareActive: Boolean(
      wishlist?.shareTokenHash &&
      wishlist.shareExpiresAt &&
      wishlist.shareExpiresAt.getTime() > Date.now(),
    ),
    shareExpiresAt: wishlist?.shareExpiresAt?.toISOString() ?? null,
    pendingMerge: Boolean(source?.items.length || guestWishlist?.items.length),
    notice: recentMerge
      ? "Your guest lists were merged. Review current quantities, prices and availability."
      : null,
  });
}

export async function mutateCart(
  database: DatabaseClient,
  owner: ShoppingOwner,
  action: "add" | "update" | "remove" | "add-favorites",
  raw: unknown,
) {
  const input =
    action === "add"
      ? addSchema.parse(raw)
      : action === "update"
        ? updateSchema.parse(raw)
        : action === "remove"
          ? removeSchema.parse(raw)
          : bulkSchema.parse(raw);
  const digest = tokenHash("request", JSON.stringify({ action, input }));
  return retryShoppingWrite(() =>
    database.$transaction(
      async (transaction) => {
        const pair = await ensurePair(transaction, owner);
        // Receipts remain on their original cart after merge; its consumed ownership can only point at this account.
        const prior = await transaction.cartOperation.findFirst({
          where: {
            requestId: input.requestId,
            OR: [
              { cartId: pair.cart.id },
              {
                cart: { mergedIntoId: pair.cart.id, consumedAt: { not: null } },
              },
            ],
          },
          orderBy: { createdAt: "asc" },
        });
        if (prior) {
          if (prior.requestDigest !== digest || prior.action !== action)
            throw new ShoppingError(
              "This request identifier was already used for a different change.",
              409,
            );
          return operationResultSchema.parse(prior.result);
        }
        if (pair.cart.version !== input.expectedVersion)
          throw new ShoppingError(conflictMessage, 409);
        await claimCart(
          transaction,
          owner,
          pair.cart.id,
          input.expectedVersion,
        );
        const items = await transaction.cartItem.findMany({
          where: { cartId: pair.cart.id },
          include: { variant: { select: { productId: true } } },
        });
        const favorites =
          action === "add-favorites"
            ? await transaction.wishlistItem.findMany({
                where: { wishlistId: pair.wishlist.id },
              })
            : [];
        let requestedProductId: string | undefined;
        if (action === "add")
          requestedProductId = (
            await transaction.variant.findUnique({
              where: { id: addSchema.parse(input).variantId },
              select: { productId: true },
            })
          )?.productId;
        const products = await shoppingProducts(
          [
            ...items.map((item) => item.variant.productId),
            ...favorites.map((item) => item.productId),
            ...(requestedProductId ? [requestedProductId] : []),
          ],
          transaction,
        );
        const options = new Map(
          products.flatMap((product) =>
            product.variants.map((variant) => [variant.id, variant] as const),
          ),
        );
        const result = { added: 0, skipped: 0, needsOption: 0 };
        const validate = (variantId: string, quantity: number) => {
          const option = options.get(variantId);
          if (
            !option ||
            option.availability !== "in_stock" ||
            quantity > Math.min(10, option.stock)
          )
            throw new ShoppingError(
              "This option is unavailable at that quantity. Review current stock and choose an in-stock option.",
            );
          return option;
        };
        if (action === "remove") {
          await transaction.cartItem.deleteMany({
            where: {
              cartId: pair.cart.id,
              variantId: removeSchema.parse(input).variantId,
            },
          });
        } else if (action === "update") {
          for (const change of updateSchema.parse(input).items) {
            if (!items.some((item) => item.variantId === change.variantId))
              throw new ShoppingError(conflictMessage, 409);
            const option = validate(change.variantId, change.quantity);
            await transaction.cartItem.update({
              where: {
                cartId_variantId: {
                  cartId: pair.cart.id,
                  variantId: change.variantId,
                },
              },
              data: {
                quantity: change.quantity,
                observedPricePoisha: option.effectivePricePoisha,
              },
            });
          }
        } else if (action === "add") {
          const change = addSchema.parse(input);
          const existing = items.find(
            (item) => item.variantId === change.variantId,
          );
          const quantity = (existing?.quantity ?? 0) + change.quantity;
          const option = validate(change.variantId, quantity);
          if (quantity > 10 || (!existing && items.length >= 100))
            throw new ShoppingError(
              "Your cart reached its item or quantity limit.",
            );
          await transaction.cartItem.upsert({
            where: {
              cartId_variantId: {
                cartId: pair.cart.id,
                variantId: change.variantId,
              },
            },
            create: {
              cartId: pair.cart.id,
              variantId: change.variantId,
              quantity,
              observedPricePoisha: option.effectivePricePoisha,
            },
            update: {
              quantity,
              observedPricePoisha: option.effectivePricePoisha,
            },
          });
          result.added = 1;
        } else {
          const byProduct = new Map(
            products.map((product) => [product.id, product]),
          );
          const quantities = new Map(
            items.map((item) => [item.variantId, item.quantity]),
          );
          for (const favorite of favorites) {
            const product = byProduct.get(favorite.productId);
            const option = favorite.variantId
              ? product?.variants.find(
                  (variant) => variant.id === favorite.variantId,
                )
              : product?.variants.length === 1
                ? product.variants[0]
                : undefined;
            if (!option) {
              if (product && product.variants.length > 1 && !favorite.variantId)
                result.needsOption++;
              else result.skipped++;
              continue;
            }
            const quantity = (quantities.get(option.id) ?? 0) + 1;
            if (
              option.availability !== "in_stock" ||
              quantity > Math.min(10, option.stock) ||
              (!quantities.has(option.id) && quantities.size >= 100)
            ) {
              result.skipped++;
              continue;
            }
            await transaction.cartItem.upsert({
              where: {
                cartId_variantId: {
                  cartId: pair.cart.id,
                  variantId: option.id,
                },
              },
              create: {
                cartId: pair.cart.id,
                variantId: option.id,
                quantity,
                observedPricePoisha: option.effectivePricePoisha,
              },
              update: {
                quantity,
                observedPricePoisha: option.effectivePricePoisha,
              },
            });
            quantities.set(option.id, quantity);
            result.added++;
          }
        }
        await shoppingView(transaction, owner); // Overflow is rejected before the transaction can commit.
        await assertOwner(transaction, owner);
        await transaction.cartOperation.create({
          data: {
            cartId: pair.cart.id,
            requestId: input.requestId,
            action,
            requestDigest: digest,
            result,
          },
        });
        return result;
      },
      { isolationLevel: "Serializable", timeout: 20000 },
    ),
  );
}
