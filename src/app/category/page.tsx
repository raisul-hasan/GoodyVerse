import Link from "next/link";
import {
  getPublishedCategories,
  getPublishedProductCount,
} from "@/server/catalog/public";
import { EmptyState } from "@/components/ui/feedback";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export const metadata = { title: "Categories — Goody Verse" };
export default async function CategoriesPage() {
  const categories = await getPublishedCategories();
  const counts = new Map(
    await Promise.all(
      categories.map(
        async (category) =>
          [
            category.id,
            await getPublishedProductCount({
              categoryId: category.id,
              ...(category.type ? { type: category.type } : {}),
            }),
          ] as const,
      ),
    ),
  );
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header>
        <p className="eyebrow">Find your next read or essential</p>
        <h1>Categories</h1>
      </header>
      {categories.length ? (
        <div className="form-stack category-groups">
          {(["book", "stationery", null] as const).map((type) => {
            const group = categories.filter(
              (category) => category.type === type,
            );
            if (!group.length) return null;
            return (
              <section className="form-stack" key={type ?? "other"}>
                <h2>
                  {type === "book"
                    ? "Books by category"
                    : type === "stationery"
                      ? "Stationery"
                      : "More categories"}
                </h2>
                <div className="directory-grid category-grid">
                  {group.map((category) => {
                    const image = category.media.find(
                      (item) => item.mediaAssetId === category.imageMediaId,
                    );
                    return (
                      <article className="directory-card" key={category.id}>
                        {image && (
                          <ImageWithFallback
                            src={
                              "/api/media/" +
                              image.mediaAssetId +
                              "?rendition=720"
                            }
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
                        <h3>
                          <Link
                            prefetch={false}
                            href={"/category/" + category.slug}
                          >
                            {category.name}
                          </Link>
                        </h3>
                        <p className="muted">
                          {counts.get(category.id) ?? 0} published products
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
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
