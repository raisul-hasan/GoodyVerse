import Link from "next/link";
import {
  getPublishedProducts,
  getPublishedCategories,
  getPublishedTaxonomy,
  getPublishedVariantOptions,
  type getPublishedProductBySlug,
} from "@/server/catalog/public";
import { publicCatalogSchema, CatalogError } from "@/server/catalog/schemas";
import { ImageWithFallback } from "../ui/image-with-fallback";
import { EmptyState, ErrorState } from "../ui/feedback";
import { Pagination } from "../ui/pagination";
import { CatalogFilters, CatalogSort } from "./catalog-filters";
import { Price } from "./price";
import { ShoppingControls } from "./shopping-controls";
type Product = NonNullable<
  Awaited<ReturnType<typeof getPublishedProductBySlug>>
>;
export type CatalogSearchParams = Record<string, string | string[] | undefined>;
export function ProductCard({
  product,
  authorName,
}: {
  product: Product;
  authorName?: string;
}) {
  const cover = product.images.find(
    (image) => image.variantId === null && image.isPrimary,
  );
  const options = product.variants.filter((variant) =>
    product.listingVariantIds.includes(variant.id),
  );
  const available = options.some(
    (variant) => variant.availability === "in_stock" && variant.stock > 0,
  );
  return (
    <article className="product-card">
      <Link
        href={"/product/" + product.slug}
        prefetch={false}
        className="product-card-cover"
        aria-label={"View " + product.title}
      >
        {cover && (
          <ImageWithFallback
            src={"/api/media/" + cover.mediaAssetId + "?rendition=720"}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            focalX={cover.focalX}
            focalY={cover.focalY}
            cover
            stationery={product.type === "stationery"}
          />
        )}
      </Link>
      <div className="product-card-body">
        <p className="eyebrow">
          {product.type === "book" ? "Book" : "Stationery"}
        </p>
        <h2>
          <Link href={"/product/" + product.slug} prefetch={false}>
            {product.title}
          </Link>
        </h2>
        {authorName && <p className="muted">{authorName}</p>}
        {product.fromPriceScope === "sale" ? (
          <span className="form-hint">Sale options from</span>
        ) : (
          product.variants.length > 1 && <span className="form-hint">From</span>
        )}
        <Price {...product.fromPrice} />
        <p className="form-hint">
          {available
            ? "In-stock options"
            : options.some((variant) => variant.availability === "pre_order")
              ? "Pre-order option"
              : "Currently out of stock"}
        </p>
        <ShoppingControls
          productId={product.id}
          title={product.title}
          variantId={
            product.variants.length === 1 ? product.variants[0].id : undefined
          }
          available={available}
          needsOption={product.variants.length > 1}
          href={"/product/" + product.slug}
        />
      </div>
    </article>
  );
}
const filterNames = [
  "q",
  "type",
  "categoryId",
  "authorId",
  "tagId",
  "format",
  "color",
  "size",
  "minPrice",
  "maxPrice",
  "inStock",
  "sort",
  "page",
] as const;
export async function CatalogResults({
  pathname,
  searchParams,
  categoryId,
  type,
  ids,
  onSale = false,
}: {
  pathname: string;
  searchParams: CatalogSearchParams;
  categoryId?: string;
  type?: "book" | "stationery";
  ids?: readonly string[];
  onSale?: boolean;
}) {
  const query: Record<string, string> = {};
  for (const key of filterNames) {
    const value = searchParams[key];
    if (Array.isArray(value))
      return (
        <ErrorState title="Check the catalog filters">
          <p>Use a single value for each filter.</p>
          <Link href={pathname}>Clear filters</Link>
        </ErrorState>
      );
    if (value !== undefined && value !== "") query[key] = value;
  }
  if (categoryId) query.categoryId = categoryId;
  if (type) query.type = type;
  const input = {
    q: query.q ?? "",
    type: query.type || undefined,
    categoryId: query.categoryId || undefined,
    authorId: query.authorId || undefined,
    tagId: query.tagId || undefined,
    format: query.format || undefined,
    color: query.color || undefined,
    size: query.size || undefined,
    minPrice: query.minPrice || undefined,
    maxPrice: query.maxPrice || undefined,
    inStock: query.inStock === "1",
    onSale,
    pageSize: 9,
    sort: query.sort || (ids ? "curated" : "newest"),
    page: query.page || 1,
    ...(ids ? { ids: [...ids] } : {}),
  };
  const checked = publicCatalogSchema.safeParse(input);
  const [categories, authors, tags, variants] = await Promise.all([
    getPublishedCategories(),
    getPublishedTaxonomy("author"),
    getPublishedTaxonomy("tag"),
    getPublishedVariantOptions(),
  ]);
  const options = {
    categories: categories.map(({ id, name }) => ({ id, name })),
    authors: authors.map(({ id, name }) => ({ id, name })),
    tags: tags.map(({ id, name }) => ({ id, name })),
    ...variants,
  };
  const controls = (
    <CatalogFilters
      pathname={pathname}
      query={query}
      options={options}
      fixedCategory={Boolean(categoryId)}
      fixedType={Boolean(type)}
      curated={Boolean(ids)}
      onSale={onSale}
    />
  );
  if (!checked.success)
    return (
      <div className="form-stack">
        {controls}
        <ErrorState title="Check the catalog filters">
          <p>
            {checked.error.issues[0]?.message ?? "Choose valid filter values."}
          </p>
        </ErrorState>
      </div>
    );
  const result = await getPublishedProducts(input)
    .then((data) => ({ ok: true as const, data }))
    .catch((error: unknown) => {
      if (!(error instanceof CatalogError)) throw error;
      return { ok: false as const, error: error.message };
    });
  if (!result.ok)
    return (
      <ErrorState title="Check the catalog filters">
        <p>{result.error}</p>
        <Link href={pathname}>Clear filters</Link>
      </ErrorState>
    );
  const data = result.data;
  const authorNames = new Map(
    authors.map((author) => [author.id, author.name]),
  );
  const first = data.total ? (data.page - 1) * data.pageSize + 1 : 0;
  const last = data.total ? first + data.products.length - 1 : 0;
  return (
    <div className="catalog-layout">
      {controls}
      <div className="catalog-results form-stack">
        <div className="catalog-toolbar">
          <p role="status">
            {data.total
              ? "Showing " +
                first +
                "–" +
                last +
                " of " +
                data.total +
                " products"
              : "No matching published products"}
          </p>
          <CatalogSort
            pathname={pathname}
            query={query}
            curated={Boolean(ids)}
          />
        </div>
        {data.products.length ? (
          <div className="product-grid catalog-product-grid">
            {data.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                authorName={
                  product.authorId
                    ? authorNames.get(product.authorId)
                    : undefined
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState title="No published products here yet">
            Try a different search or filter, or return after new products are
            published.
          </EmptyState>
        )}
        <Pagination
          page={data.page}
          pages={data.pages}
          pathname={pathname}
          query={query}
        />
      </div>
    </div>
  );
}
