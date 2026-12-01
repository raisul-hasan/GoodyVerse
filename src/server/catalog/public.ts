import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { productSnapshotSchema, slugSchema } from "./schemas";
import { priceCatalogVariant } from "../pricing";

/** Never read mutable draft titles/prices/links when serving the public product. */
export async function getPublishedProductBySlug(
  slug: string,
  database: DatabaseClient = getDatabase(),
) {
  if (!slugSchema.safeParse(slug).success) return null;
  const product = await database.product.findFirst({
    where: {
      publishedSlug: slug,
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: {
      id: true,
      publishedSnapshot: { select: { data: true } },
      variants: { select: { id: true, stock: true } },
    },
  });
  const parsed = productSnapshotSchema.safeParse(
    product?.publishedSnapshot?.data,
  );
  if (
    !product ||
    !parsed.success ||
    parsed.data.id !== product.id ||
    parsed.data.slug !== slug
  )
    return null;
  const stocks = new Map(
    product.variants.map((variant) => [variant.id, variant.stock]),
  );
  return {
    ...parsed.data,
    variants: parsed.data.variants
      .filter((variant) => variant.isActive && stocks.has(variant.id))
      .map((variant) => ({
        ...variant,
        ...priceCatalogVariant({
          pricePoisha: variant.pricePoisha,
          compareAtPricePoisha: variant.compareAtPricePoisha,
        }),
        stock: stocks.get(variant.id)!,
      })),
  };
}
