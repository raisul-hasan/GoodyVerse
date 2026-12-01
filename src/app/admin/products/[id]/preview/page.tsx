import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getProductDraft } from "@/server/catalog/admin";
import { getProductPreview } from "@/server/catalog/publication";
import { getPreviewMediaMetadata } from "@/server/media/service";
import { priceCatalogVariant } from "@/server/pricing";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { EmptyState } from "@/components/ui/feedback";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { Price } from "@/components/shop/price";
export default async function ProductPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage("catalog.preview");
  const { id } = await params;
  const saved = await getProductDraft(actor.session.id, id);
  const { draft, stock } = await getProductPreview(actor.session.id, {
    id,
    version: saved.version,
  });
  const bodyMedia = await getPreviewMediaMetadata(
    actor.session.id,
    draft.description.flatMap((block) =>
      block.type === "image" ? [block.mediaAssetId] : [],
    ),
  );
  const primary =
    draft.images.find((image) => image.variantId === null && image.isPrimary) ??
    draft.images[0];
  return (
    <section className="form-stack">
      <header className="preview-notice">
        <p className="eyebrow">Private draft preview</p>
        <p>
          Only an authorized administrator can see this saved draft. Stock is
          live; the current public version is unchanged.
        </p>
        <Link href={"/admin/products/" + id}>Return to editor</Link>
      </header>
      <div className="editor-grid">
        <div>
          {primary ? (
            <ImageWithFallback
              src={
                "/api/media/" +
                primary.mediaAssetId +
                "?preview=1&rendition=1200"
              }
              alt={primary.alt}
              width={primary.width}
              height={primary.height}
              focalX={primary.focalX}
              focalY={primary.focalY}
              cover
            />
          ) : (
            <EmptyState title="No cover selected">
              Choose a primary product image before publishing.
            </EmptyState>
          )}
        </div>
        <div className="form-stack">
          <h1>{draft.title || "Untitled draft"}</h1>
          <p>{draft.summary}</p>
          <h2>Variants</h2>
          {draft.variants.length ? (
            draft.variants.map((variant) => (
              <div className="editor-card form-stack" key={variant.id}>
                <h3>
                  {[
                    variant.edition,
                    variant.format,
                    variant.color,
                    variant.size,
                  ]
                    .filter(Boolean)
                    .join(" · ") || variant.sku}
                </h3>
                <Price
                  {...priceCatalogVariant({
                    pricePoisha: variant.pricePoisha,
                    compareAtPricePoisha: variant.compareAtPricePoisha,
                  })}
                />
                <p>
                  SKU: {variant.sku} · Stock:{" "}
                  {stock.find((item) => item.id === variant.id)?.stock ?? 0}
                </p>
                {!variant.isActive && (
                  <p className="form-hint">
                    Inactive in this draft; excluded from publication.
                  </p>
                )}
              </div>
            ))
          ) : (
            <EmptyState title="No variants saved">
              Add an active variant before publishing.
            </EmptyState>
          )}
        </div>
      </div>
      <ContentBlocks blocks={draft.description} images={bodyMedia} preview />
    </section>
  );
}
