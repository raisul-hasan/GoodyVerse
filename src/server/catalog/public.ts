import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import {
  productSnapshotSchema,
  collectionSnapshotSchema,
  slugSchema,
} from "./schemas";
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

export async function getPublishedCollectionBySlug(
  slug: string,
  database: DatabaseClient = getDatabase(),
) {
  if (!slugSchema.safeParse(slug).success) return null;
  const collection = await database.collection.findFirst({
    where: {
      publishedSlug: slug,
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
  });
  const parsed = collectionSnapshotSchema.safeParse(
    collection?.publishedSnapshot?.data,
  );
  if (
    !collection ||
    !parsed.success ||
    parsed.data.id !== collection.id ||
    parsed.data.slug !== slug
  )
    return null;
  const rows = await database.product.findMany({
    where: {
      id: { in: parsed.data.productIds },
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: { id: true, publishedSlug: true },
  });
  const slugs = new Map(rows.map((row) => [row.id, row.publishedSlug]));
  const products = (
    await Promise.all(
      parsed.data.productIds.map((id) => {
        const productSlug = slugs.get(id);
        return productSlug
          ? getPublishedProductBySlug(productSlug, database)
          : null;
      }),
    )
  ).filter((product) => product !== null);
  return {
    ...parsed.data,
    productIds: products.map((product) => product.id),
    products,
  };
}
