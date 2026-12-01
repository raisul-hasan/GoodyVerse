import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getCollectionDraft } from "@/server/catalog/collections";
import { listMedia, getPreviewMediaMetadata } from "@/server/media/service";
import { CollectionEditor } from "@/components/admin/collection-editor";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const preview = (await searchParams).preview === "1";
  const actor = await requireAdminPage(
    preview ? "collection.read" : "collection.write",
  );
  const { id } = await params;
  const collection = await getCollectionDraft(actor.session.id, id);
  if (preview) {
    const cover = collection.draft.media.find(
      (item) => item.mediaAssetId === collection.draft.imageMediaId,
    );
    const images = collection.draft.media.map((item) => ({
      ...item,
      id: item.mediaAssetId,
    }));
    return (
      <section className="form-stack">
        <p className="eyebrow">Private saved collection preview</p>
        <h1>{collection.draft.name}</h1>
        <p>
          Saved version {collection.version}. Only an assured administrator can
          see this preview.
        </p>
        {cover && (
          <ImageWithFallback
            src={
              "/api/media/" + cover.mediaAssetId + "?preview=1&rendition=720"
            }
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            focalX={cover.focalX}
            focalY={cover.focalY}
          />
        )}
        <ContentBlocks
          blocks={collection.draft.description}
          images={images}
          preview
        />
        {collection.draft.productIds.length ? (
          <ol>
            {collection.draft.productIds.map((productId) => (
              <li key={productId}>
                {collection.products.find((product) => product.id === productId)
                  ?.title || "Untitled draft"}
              </li>
            ))}
          </ol>
        ) : (
          <p>This collection has no products yet.</p>
        )}
        <Link href={"/admin/collections/" + id}>Back to collection editor</Link>
      </section>
    );
  }
  const [media, selected] = await Promise.all([
    listMedia(actor.session.id),
    getPreviewMediaMetadata(
      actor.session.id,
      collection.draft.media.map((item) => item.mediaAssetId),
    ),
  ]);
  return (
    <CollectionEditor
      initial={collection}
      media={[
        ...media,
        ...selected.filter(
          (item) => !media.some((recent) => recent.id === item.id),
        ),
      ]}
    />
  );
}
