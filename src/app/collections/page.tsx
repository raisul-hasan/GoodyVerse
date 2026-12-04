import Link from "next/link";
import { getPublishedCollections } from "@/server/catalog/public";
import { EmptyState } from "@/components/ui/feedback";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export const metadata = { title: "Collections — Goody Verse" };
export default async function CollectionsPage() {
  const collections = await getPublishedCollections();
  return (
    <div className="container-shell content-section form-stack">
      <header>
        <p className="eyebrow">Selected by the shop</p>
        <h1>Collections</h1>
      </header>
      {collections.length ? (
        <div className="directory-grid">
          {collections.map((collection) => {
            const image = collection.media.find(
              (item) => item.mediaAssetId === collection.imageMediaId,
            );
            return (
              <article className="editor-card form-stack" key={collection.id}>
                {image && (
                  <ImageWithFallback
                    src={"/api/media/" + image.mediaAssetId + "?rendition=720"}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    focalX={image.focalX}
                    focalY={image.focalY}
                  />
                )}
                <h2>
                  <Link
                    prefetch={false}
                    href={"/collections/" + collection.slug}
                  >
                    {collection.name}
                  </Link>
                </h2>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No published collections yet">
          Collections will appear here after they are published.
        </EmptyState>
      )}
    </div>
  );
}
