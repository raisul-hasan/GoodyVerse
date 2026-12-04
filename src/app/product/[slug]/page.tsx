import { notFound } from "next/navigation";
import {
  getPublishedProductBySlug,
  getPublishedTaxonomy,
} from "@/server/catalog/public";
import { VariantSelector } from "@/components/shop/variant-selector";
import { ContentBlocks } from "@/components/shop/content-blocks";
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
    <article className="container-shell content-section form-stack product-details">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: product.title },
        ]}
      />
      <header>
        <p className="eyebrow">
          {product.type === "book" ? "Books" : "Stationery"}
        </p>
        <h1>{product.title}</h1>
        {author && <p className="lead">By {author.name}</p>}
        <p>{product.summary}</p>
      </header>
      <VariantSelector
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
          <dl className="form-stack">
            {specifications.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </article>
  );
}
