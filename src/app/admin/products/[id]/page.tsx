import { requireAdminPage } from "@/server/auth/admin-session";
import { getProductDraft } from "@/server/catalog/admin";
import { listTaxonomyDrafts } from "@/server/catalog/taxonomy";
import { listMedia, getPreviewMediaMetadata } from "@/server/media/service";
import { ProductEditor } from "@/components/admin/product-editor";
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage("catalog.update");
  const { id } = await params;
  const [product, taxonomy, media] = await Promise.all([
    getProductDraft(actor.session.id, id),
    listTaxonomyDrafts(actor.session.id),
    listMedia(actor.session.id),
  ]);
  const selected = await getPreviewMediaMetadata(
    actor.session.id,
    product.draft.images.map((image) => image.mediaAssetId),
  );
  const available = [
    ...media,
    ...selected.filter(
      (image) => !media.some((recent) => recent.id === image.id),
    ),
  ];
  return (
    <ProductEditor initial={product} taxonomy={taxonomy} media={available} />
  );
}
