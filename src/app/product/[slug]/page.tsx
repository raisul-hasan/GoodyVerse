import { notFound } from "next/navigation";
import {
  getPublishedProductBySlug,
  getPublishedTaxonomy,
  getPublishedProducts,
} from "@/server/catalog/public";
import { VariantSelector } from "@/components/shop/variant-selector";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { ProductCard } from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const product = await getPublishedProductBySlug((await params).slug);
  return product
    ? {
        title: product.seoTitle || product.title,
        description: product.seoDescription || product.summary,
      }
    : { title: "Product not found" };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();
  const authors = product.authorId ? await getPublishedTaxonomy("author") : [];
  const author = authors.find((item) => item.id === product.authorId);
  const related = await getPublishedProducts({
    type: product.type,
    ...(product.categoryIds[0] ? { categoryId: product.categoryIds[0] } : {}),
    pageSize: 9,
  });
  const relatedProducts = related.products
    .filter((item) => item.id !== product.id)
    .slice(0, 4);
  const specifications = [
    ["ISBN", product.isbn],
    ["Language", product.language],
    ["Publisher or brand", product.publisherBrand],
    ["Pages", product.pages],
    ["Dimensions", product.dimensions],
    ["Binding", product.binding],
    ["Paper", product.paper],
    ["Cover finish", product.coverFinish],
  ].filter(([, value]) => value !== null && value !== "");
  return (
    <article className="container-shell storefront-shell content-section form-stack product-details">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: product.title },
        ]}
      />
      <VariantSelector
        productId={product.id}
        productSlug={slug}
        title={product.title}
        authorName={author?.name}
        summary={product.summary}
        variants={product.variants}
        images={product.images}
        stationery={product.type === "stationery"}
      />
      <section className="form-stack">
        <h2>About this {product.type === "book" ? "book" : "item"}</h2>
        <ContentBlocks
          blocks={product.description}
          images={product.media.map((image) => ({
            ...image,
            id: image.mediaAssetId,
          }))}
        />
      </section>
      {specifications.length > 0 && (
        <section>
          <h2>Details</h2>
          <dl className="product-specifications">
            {specifications.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {relatedProducts.length > 0 && (
        <section className="form-stack related-products">
          <h2>More to explore</h2>
          <div className="product-grid">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                authorName={authors.find((a) => a.id === item.authorId)?.name}
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
