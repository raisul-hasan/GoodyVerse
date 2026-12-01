import { notFound } from "next/navigation";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getTaxonomyDraft } from "@/server/catalog/taxonomy";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export default async function ContentPreviewPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  if (type !== "author" && type !== "category" && type !== "tag") notFound();
  const actor = await requireAdminPage("taxonomy.read");
  const { draft, version } = await getTaxonomyDraft(actor.session.id, {
    kind: type,
    id,
  });
  const cover = draft.media.find(
    (item) => item.mediaAssetId === draft.imageMediaId,
  );
  return (
    <section className="form-stack">
      <p className="eyebrow">Private saved catalog preview</p>
      <h1>{draft.name}</h1>
      <p>
        Saved version {version}. Only an assured administrator can view this
        draft.
      </p>
      {cover && (
        <ImageWithFallback
          src={"/api/media/" + cover.mediaAssetId + "?preview=1&rendition=720"}
          alt={cover.alt}
          width={cover.width}
          height={cover.height}
          focalX={cover.focalX}
          focalY={cover.focalY}
        />
      )}
      <ContentBlocks
        blocks={draft.description}
        images={draft.media.map((item) => ({ ...item, id: item.mediaAssetId }))}
        preview
      />
    </section>
  );
}
