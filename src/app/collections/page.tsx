import Link from "next/link";
import {
  getPublishedCollections,
  getPublishedProductCount,
} from "@/server/catalog/public";
import { EmptyState } from "@/components/ui/feedback";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export const metadata = { title: "Collections — Goody Verse" };
export default async function CollectionsPage() {
  const collections = await getPublishedCollections();
  const counts = new Map(
    await Promise.all(
      collections.map(
        async (collection) =>
          [
            collection.id,
            await getPublishedProductCount({ ids: collection.productIds }),
          ] as const,
      ),
    ),
  );
  const ordered = [
    ...collections.filter((item) => item.isFeatured),
    ...collections.filter((item) => !item.isFeatured),
  ];
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header>
        <p className="eyebrow">Selected by the shop</p>
        <h1>Collections</h1>
      </header>
      {collections.length ? (
        <div className="collections-grid">
          {ordered.map((collection) => {
            const image = collection.media.find(
              (item) => item.mediaAssetId === collection.imageMediaId,
            );
            const summary = collection.description.find(
              (block) => block.type === "paragraph",
            )?.text;
            return (
              <article
                className={
                  collection.isFeatured
                    ? "collection-card collection-featured"
                    : "collection-card"
                }
                key={collection.id}
              >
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
                <div className="form-stack">
                  <p className="eyebrow">
                    {collection.isFeatured
                      ? "Featured collection"
                      : "Collection"}
                  </p>
                  <h2>
                    <Link
                      prefetch={false}
                      href={"/collections/" + collection.slug}
                    >
                      {collection.name}
                    </Link>
                  </h2>
                  {summary && <p className="muted">{summary}</p>}
                  <p className="muted">
                    {counts.get(collection.id) ?? 0} published products
                  </p>
                  <Link
                    prefetch={false}
                    className={collection.isFeatured ? "button" : undefined}
                    href={"/collections/" + collection.slug}
                  >
                    Explore collection <span aria-hidden="true">→</span>
                  </Link>
                </div>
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
