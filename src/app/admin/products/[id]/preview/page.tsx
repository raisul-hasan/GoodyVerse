import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getProductDraft } from "@/server/catalog/admin";
import { getProductPreview } from "@/server/catalog/publication";
import { price } from "@/server/pricing";
import { VariantSelector } from "@/components/shop/variant-selector";
import { ContentBlocks } from "@/components/shop/content-blocks";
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
  const bodyMedia = draft.media.map((image) => ({
    ...image,
    id: image.mediaAssetId,
  }));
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
      <h1>{draft.title || "Untitled draft"}</h1>
      <p>{draft.summary}</p>
      <VariantSelector
        preview
        images={draft.images}
        variants={draft.variants.map((variant) => ({
          ...variant,
          ...price({
            kind: "catalog",
            pricePoisha: variant.pricePoisha,
            compareAtPricePoisha: variant.compareAtPricePoisha,
          }),
          stock: stock.find((item) => item.id === variant.id)?.stock ?? 0,
        }))}
      />
      <ContentBlocks blocks={draft.description} images={bodyMedia} preview />
    </section>
  );
}
