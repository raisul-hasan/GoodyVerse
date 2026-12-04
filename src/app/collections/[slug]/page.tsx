import { notFound } from "next/navigation";
import { getPublishedCollectionSnapshot } from "@/server/catalog/public";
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
  const collection = await getPublishedCollectionSnapshot((await params).slug);
  return {
    title: collection
      ? collection.name + " — Goody Verse"
      : "Collection not found",
  };
}
export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const collection = await getPublishedCollectionSnapshot((await params).slug);
  if (!collection) notFound();
  const image = collection.media.find(
    (item) => item.mediaAssetId === collection.imageMediaId,
  );
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Collections", href: "/collections" },
          { label: collection.name },
        ]}
      />
      <div className="directory-introduction">
        <header>
          <h1>{collection.name}</h1>
        </header>
        {image && (
          <div className="collection-image">
            <ImageWithFallback
              src={"/api/media/" + image.mediaAssetId + "?rendition=1200"}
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
          blocks={collection.description}
          images={collection.media.map((item) => ({
            ...item,
            id: item.mediaAssetId,
          }))}
        />
      </div>
      <CatalogResults
        pathname={"/collections/" + collection.slug}
        searchParams={await searchParams}
        ids={collection.productIds}
      />
    </div>
  );
}
