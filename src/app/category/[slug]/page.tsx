import { notFound } from "next/navigation";
import { getPublishedCategoryBySlug } from "@/server/catalog/public";
import {
  CatalogResults,
  type CatalogSearchParams,
} from "@/components/shop/product-card";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const category = await getPublishedCategoryBySlug((await params).slug);
  return {
    title: category ? category.name + " — Goody Verse" : "Category not found",
  };
}
export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const category = await getPublishedCategoryBySlug((await params).slug);
  if (!category) notFound();
  const image = category.media.find(
    (item) => item.mediaAssetId === category.imageMediaId,
  );
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Categories", href: "/category" },
          { label: category.name },
        ]}
      />
      <div className="directory-introduction">
        <header>
          <p className="eyebrow">
            {category.type === "book" ? "Books" : "Stationery"}
          </p>
          <h1>{category.name}</h1>
        </header>
        {image && (
          <div className="collection-image">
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
          </div>
        )}
        <ContentBlocks
          blocks={category.description}
          images={category.media.map((image) => ({
            ...image,
            id: image.mediaAssetId,
          }))}
        />
      </div>
      <CatalogResults
        pathname={"/category/" + category.slug}
        searchParams={await searchParams}
        categoryId={category.id}
        type={category.type ?? undefined}
      />
    </div>
  );
}
