import Link from "next/link";
import { getPublishedCategories } from "@/server/catalog/public";
import { EmptyState } from "@/components/ui/feedback";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export const metadata = { title: "Categories — Goody Verse" };
export default async function CategoriesPage() {
  const categories = await getPublishedCategories();
  return (
    <div className="container-shell content-section form-stack">
      <header>
        <p className="eyebrow">Find your next read or essential</p>
        <h1>Categories</h1>
      </header>
      {categories.length ? (
        <div className="directory-grid">
          {categories.map((category) => {
            const image = category.media.find(
              (item) => item.mediaAssetId === category.imageMediaId,
            );
            return (
              <article className="editor-card" key={category.id}>
                {image && (
                  <ImageWithFallback
                    src={"/api/media/" + image.mediaAssetId + "?rendition=720"}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    focalX={image.focalX}
                    focalY={image.focalY}
                    cover
                    stationery
                  />
                )}
                <p className="eyebrow">
                  {category.type === "book" ? "Books" : "Stationery"}
                </p>
                <h2>
                  <Link prefetch={false} href={"/category/" + category.slug}>
                    {category.name}
                  </Link>
                </h2>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No published categories yet">
          Categories will appear here after they are published.
        </EmptyState>
      )}
    </div>
  );
}
