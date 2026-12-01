import { notFound } from "next/navigation";
import { getPublishedProductBySlug } from "@/server/catalog/public";
import { VariantSelector } from "@/components/shop/variant-selector";
import { ContentBlocks } from "@/components/shop/content-blocks";
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();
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
      <header>
        <p className="eyebrow">
          {product.type === "book" ? "Books" : "Stationery"}
        </p>
        <h1>{product.title}</h1>
        <p>{product.summary}</p>
      </header>
      <VariantSelector variants={product.variants} images={product.images} />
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
