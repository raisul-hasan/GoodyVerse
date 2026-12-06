import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import {
  productSnapshotSchema,
  collectionSnapshotSchema,
  slugSchema,
  publicCatalogSchema,
  publicCatalogCountSchema,
  taxonomySnapshotSchema,
  parseCatalogInput,
} from "./schemas";
import { price } from "../pricing";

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
      publishedSlug: true,
      publishedSnapshot: { select: { data: true } },
      variants: { select: { id: true, stock: true } },
    },
  });
  return product ? productFromRow(product) : null;
}

const publishedState = () => ({
  status: "published" as const,
  publishedAt: { lte: new Date() },
  publishedSnapshotId: { not: null },
});
function snapshotCondition(data: Prisma.JsonFilter): Prisma.ProductWhereInput {
  return { publishedSnapshot: { is: { data } } };
}
const publicProductSelect = {
  id: true,
  publishedSlug: true,
  publishedSnapshot: { select: { data: true } },
  variants: { select: { id: true, stock: true } },
} satisfies Prisma.ProductSelect;
type PublishedRow = Prisma.ProductGetPayload<{
  select: typeof publicProductSelect;
}>;
type SaleOptionFilter = { format?: string; color?: string; size?: string };
function productFromRow(product: PublishedRow, saleOptions?: SaleOptionFilter) {
  const parsed = productSnapshotSchema.safeParse(
    product.publishedSnapshot?.data,
  );
  if (
    !parsed.success ||
    parsed.data.id !== product.id ||
    parsed.data.slug !== product.publishedSlug
  )
    return null;
  const stocks = new Map(
    product.variants.map((variant) => [variant.id, variant.stock]),
  );
  const variants = parsed.data.variants
    .filter((variant) => variant.isActive && stocks.has(variant.id))
    .map((variant) => ({
      ...variant,
      ...price({
        kind: "catalog",
        pricePoisha: variant.pricePoisha,
        compareAtPricePoisha: variant.compareAtPricePoisha,
      }),
      stock: stocks.get(variant.id)!,
    }));
  if (!variants.length) return null;
  const priced = saleOptions
    ? variants.filter(
        (variant) =>
          variant.originalPricePoisha !== null &&
          (!saleOptions.format || variant.format === saleOptions.format) &&
          (!saleOptions.color || variant.color === saleOptions.color) &&
          (!saleOptions.size || variant.size === saleOptions.size),
      )
    : variants;
  if (!priced.length) return null;
  const lowest = priced.reduce((selected, variant) =>
    variant.effectivePricePoisha < selected.effectivePricePoisha
      ? variant
      : selected,
  );
  return {
    ...parsed.data,
    variants,
    fromPriceScope: saleOptions ? ("sale" as const) : ("all" as const),
    listingVariantIds: priced.map((variant) => variant.id),
    fromPrice: {
      effectivePricePoisha: lowest.effectivePricePoisha,
      originalPricePoisha: lowest.originalPricePoisha,
      discountPercent: lowest.discountPercent,
    },
  };
}
export async function getPublishedProducts(
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(publicCatalogSchema, input);
  const variantScope: Prisma.VariantWhereInput = {
    isActive: true,
    ...(parsed.onSale
      ? {
          compareAtPricePoisha: { gt: database.variant.fields.pricePoisha },
          ...(parsed.format ? { format: parsed.format } : {}),
          ...(parsed.color ? { color: parsed.color } : {}),
          ...(parsed.size ? { size: parsed.size } : {}),
        }
      : {}),
  };
  const and: Prisma.ProductWhereInput[] = [
    snapshotCondition({ path: ["schema"], equals: 1 }),
    { variants: { some: variantScope } },
  ];
  if (parsed.ids) and.push({ id: { in: parsed.ids } });
  if (parsed.type)
    and.push(snapshotCondition({ path: ["type"], equals: parsed.type }));
  if (parsed.categoryId)
    and.push(
      snapshotCondition({
        path: ["categoryIds"],
        array_contains: [parsed.categoryId],
      }),
    );
  if (parsed.tagId)
    and.push(
      snapshotCondition({ path: ["tagIds"], array_contains: [parsed.tagId] }),
    );
  if (parsed.authorId)
    and.push(
      snapshotCondition({ path: ["authorId"], equals: parsed.authorId }),
    );
  if (parsed.featured)
    and.push(snapshotCondition({ path: ["isFeatured"], equals: true }));
  if (parsed.format || parsed.color || parsed.size)
    and.push(
      snapshotCondition({
        path: ["variants"],
        array_contains: [
          {
            isActive: true,
            ...(parsed.format ? { format: parsed.format } : {}),
            ...(parsed.color ? { color: parsed.color } : {}),
            ...(parsed.size ? { size: parsed.size } : {}),
          },
        ],
      }),
    );
  if (parsed.inStock)
    and.push({
      variants: {
        some: { ...variantScope, availability: "in_stock", stock: { gt: 0 } },
      },
    });
  // Filter the product's displayed "from" price, rather than matching a costly alternative edition.
  if (parsed.minPrice !== undefined)
    and.push({
      variants: {
        none: { ...variantScope, pricePoisha: { lt: parsed.minPrice } },
      },
    });
  if (parsed.maxPrice !== undefined)
    and.push({
      variants: {
        some: { ...variantScope, pricePoisha: { lte: parsed.maxPrice } },
      },
    });
  return database.$transaction(
    async (transaction) => {
      if (parsed.q) {
        and.push({
          OR: [
            ...["title", "summary", "isbn", "publisherBrand"].map((field) =>
              snapshotCondition({
                path: [field],
                string_contains: parsed.q,
                mode: "insensitive",
              }),
            ),
            {
              author: {
                is: {
                  ...publishedState(),
                  publishedSnapshot: {
                    is: {
                      data: {
                        path: ["name"],
                        string_contains: parsed.q,
                        mode: "insensitive",
                      },
                    },
                  },
                },
              },
            },
          ],
        });
      }
      const where: Prisma.ProductWhereInput = { ...publishedState(), AND: and };
      const total = await transaction.product.count({ where });
      const pages = Math.max(1, Math.ceil(total / parsed.pageSize));
      const page = Math.min(parsed.page, pages);
      const skip = (page - 1) * parsed.pageSize;
      let rows: PublishedRow[];
      if (parsed.sort === "curated") {
        const matching = await transaction.product.findMany({
          where,
          select: { id: true },
        });
        const visible = new Set(matching.map((row) => row.id));
        const ids = [...new Set(parsed.ids)]
          .filter((id) => visible.has(id))
          .slice(skip, skip + parsed.pageSize);
        const selected = await transaction.product.findMany({
          where: { AND: [where, { id: { in: ids } }] },
          select: publicProductSelect,
        });
        const byId = new Map(selected.map((row) => [row.id, row]));
        rows = ids.flatMap((id) => {
          const row = byId.get(id);
          return row ? [row] : [];
        });
      } else if (parsed.sort === "newest")
        rows = await transaction.product.findMany({
          where,
          select: publicProductSelect,
          orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
          skip,
          take: parsed.pageSize,
        });
      else {
        const grouped = await transaction.variant.groupBy({
          by: ["productId"],
          where: { ...variantScope, product: { is: where } },
          _min: { pricePoisha: true },
          orderBy: [
            {
              _min: {
                pricePoisha: parsed.sort === "price-asc" ? "asc" : "desc",
              },
            },
            { productId: "asc" },
          ],
          skip,
          take: parsed.pageSize,
        });
        const selected = await transaction.product.findMany({
          where: {
            AND: [where, { id: { in: grouped.map((item) => item.productId) } }],
          },
          select: publicProductSelect,
        });
        const byId = new Map(selected.map((item) => [item.id, item]));
        rows = grouped.flatMap((item) => {
          const row = byId.get(item.productId);
          return row ? [row] : [];
        });
      }
      return {
        products: rows
          .map((row) =>
            productFromRow(
              row,
              parsed.onSale
                ? {
                    format: parsed.format,
                    color: parsed.color,
                    size: parsed.size,
                  }
                : undefined,
            ),
          )
          .filter((product) => product !== null),
        total,
        page,
        pages,
        pageSize: parsed.pageSize,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export async function getPublishedTaxonomy(
  kind: "author" | "category" | "tag",
  database: DatabaseClient = getDatabase(),
) {
  const query = {
    where: { ...publishedState() },
    select: {
      id: true,
      publishedSlug: true,
      publishedSnapshot: { select: { data: true } },
    },
  };
  const rows =
    kind === "author"
      ? await database.author.findMany(query)
      : kind === "category"
        ? await database.category.findMany(query)
        : await database.tag.findMany(query);
  return rows
    .flatMap((row) => {
      const result = taxonomySnapshotSchema.safeParse(
        row.publishedSnapshot?.data,
      );
      return result.success &&
        result.data.kind === kind &&
        result.data.id === row.id &&
        result.data.slug === row.publishedSlug
        ? [result.data]
        : [];
    })
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    );
}
export async function getPublishedCategories(
  database: DatabaseClient = getDatabase(),
) {
  return getPublishedTaxonomy("category", database);
}

/** Count current publications, never retained historical membership rows. */
export async function getPublishedProductCount(
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(publicCatalogCountSchema, input);
  const and: Prisma.ProductWhereInput[] = [
    snapshotCondition({ path: ["schema"], equals: 1 }),
    { variants: { some: { isActive: true } } },
  ];
  if (parsed.categoryId)
    and.push(
      snapshotCondition({
        path: ["categoryIds"],
        array_contains: [parsed.categoryId],
      }),
    );
  if (parsed.type)
    and.push(snapshotCondition({ path: ["type"], equals: parsed.type }));
  if (parsed.ids) and.push({ id: { in: parsed.ids } });
  return database.product.count({ where: { ...publishedState(), AND: and } });
}

const categoryCountRowsSchema = z.array(
  z.object({
    category_id: z.string(),
    type: z.string().nullable(),
    count: z.number().int().nonnegative(),
  }),
);
/** One grouped read keeps directory size from monopolizing the connection queue. */
export async function getPublishedCategoryCounts(
  database: DatabaseClient = getDatabase(),
) {
  const rows = categoryCountRowsSchema.parse(
    await database.$queryRaw`
    SELECT membership.category_id, snapshot.data->>'type' AS type,
           count(DISTINCT product.id)::integer AS count
    FROM goody_verse.products AS product
    JOIN goody_verse.publication_snapshots AS snapshot
      ON snapshot.id = product.published_snapshot_id
    CROSS JOIN LATERAL jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(snapshot.data->'categoryIds') = 'array'
        THEN snapshot.data->'categoryIds' ELSE '[]'::jsonb END
    ) AS membership(category_id)
    WHERE product.status = 'published'
      AND product.published_at <= ${new Date()}
      AND snapshot.data->'schema' = '1'::jsonb
      AND EXISTS (
        SELECT 1 FROM goody_verse.variants AS variant
        WHERE variant.product_id = product.id AND variant.is_active
      )
    GROUP BY membership.category_id, snapshot.data->>'type'
  `,
  );
  const counts = new Map<
    string,
    { all: number; book: number; stationery: number }
  >();
  for (const row of rows) {
    const count = counts.get(row.category_id) ?? {
      all: 0,
      book: 0,
      stationery: 0,
    };
    count.all += row.count;
    if (row.type === "book" || row.type === "stationery")
      count[row.type] += row.count;
    counts.set(row.category_id, count);
  }
  return counts;
}

export async function getPublishedVariantOptions(
  database: DatabaseClient = getDatabase(),
) {
  const where = {
    isActive: true,
    product: {
      is: {
        ...publishedState(),
        ...snapshotCondition({ path: ["schema"], equals: 1 }),
      },
    },
  };
  const [formats, colors, sizes] = await Promise.all([
    database.variant.findMany({
      where: { ...where, format: { not: null } },
      select: { format: true },
      distinct: ["format"],
      orderBy: { format: "asc" },
    }),
    database.variant.findMany({
      where: { ...where, color: { not: null } },
      select: { color: true },
      distinct: ["color"],
      orderBy: { color: "asc" },
    }),
    database.variant.findMany({
      where: { ...where, size: { not: null } },
      select: { size: true },
      distinct: ["size"],
      orderBy: { size: "asc" },
    }),
  ]);
  return {
    formats: formats.flatMap((row) => (row.format ? [row.format] : [])),
    colors: colors.flatMap((row) => (row.color ? [row.color] : [])),
    sizes: sizes.flatMap((row) => (row.size ? [row.size] : [])),
  };
}

export async function getPublishedCollections(
  database: DatabaseClient = getDatabase(),
) {
  const rows = await database.collection.findMany({
    where: publishedState(),
    select: {
      id: true,
      publishedSlug: true,
      publishedSnapshot: { select: { data: true } },
    },
  });
  return rows
    .flatMap((row) => {
      const parsed = collectionSnapshotSchema.safeParse(
        row.publishedSnapshot?.data,
      );
      return parsed.success &&
        parsed.data.id === row.id &&
        parsed.data.slug === row.publishedSlug
        ? [parsed.data]
        : [];
    })
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    );
}
export async function getPublishedCollectionSnapshot(
  slug: string,
  database: DatabaseClient = getDatabase(),
) {
  if (!slugSchema.safeParse(slug).success) return null;
  const row = await database.collection.findFirst({
    where: { ...publishedState(), publishedSlug: slug },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
  });
  const parsed = collectionSnapshotSchema.safeParse(
    row?.publishedSnapshot?.data,
  );
  return row &&
    parsed.success &&
    parsed.data.id === row.id &&
    parsed.data.slug === slug
    ? parsed.data
    : null;
}
export async function getPublishedCategoryBySlug(
  slug: string,
  database: DatabaseClient = getDatabase(),
) {
  if (!slugSchema.safeParse(slug).success) return null;
  const row = await database.category.findFirst({
    where: { ...publishedState(), publishedSlug: slug },
    select: { id: true, publishedSnapshot: { select: { data: true } } },
  });
  const result = taxonomySnapshotSchema.safeParse(row?.publishedSnapshot?.data);
  return row &&
    result.success &&
    result.data.kind === "category" &&
    result.data.id === row.id &&
    result.data.slug === slug
    ? result.data
    : null;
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

/** Bounded published-only batch lookup; never expose mutable drafts or create a per-item query loop. */
export async function getPublishedProductsByIds(
  ids: readonly string[],
  database: DatabaseClient | Prisma.TransactionClient = getDatabase(),
) {
  const unique = [...new Set(ids)];
  if (unique.length > 200 || unique.some((id) => !/^[a-f0-9-]{36}$/.test(id)))
    throw new Error("Invalid product list.");
  if (!unique.length) return [];
  const rows = await database.product.findMany({
    where: { id: { in: unique }, ...publishedState() },
    select: publicProductSelect,
  });
  return rows.map((row) => productFromRow(row)).filter((row) => row !== null);
}
