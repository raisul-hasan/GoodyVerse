import Link from "next/link";
import {
  getPublishedHomepage,
  getPublishedContent,
  getPublishedStoreSettings,
} from "@/server/cms/public";
import {
  getPublishedCategories,
  getPublishedCollections,
  getPublishedProducts,
  getPublishedTaxonomy,
} from "@/server/catalog/public";
import { ProductCard } from "@/components/shop/product-card";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import type { CmsSnapshot } from "@/server/cms/schemas";
type Section = Extract<CmsSnapshot, { kind: "homepage" }>;
async function FeaturedProducts({
  section,
  authors,
}: {
  section: Section;
  authors: ReadonlyMap<string, string>;
}) {
  if (!section.productIds.length) return null;
  const result = await getPublishedProducts({
    ids: section.productIds,
    sort: "curated",
    pageSize: 48,
  });
  const remaining =
    result.pages > 1
      ? await getPublishedProducts({
          ids: section.productIds,
          sort: "curated",
          pageSize: 48,
          page: 2,
        })
      : null;
  return (
    <div className="product-grid home-product-grid">
      {[...result.products, ...(remaining?.products ?? [])].map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          authorName={
            product.authorId ? authors.get(product.authorId) : undefined
          }
        />
      ))}
    </div>
  );
}
export default async function HomePage() {
  const [sections, store, categories, collections, authors, banners] =
    await Promise.all([
      getPublishedHomepage(),
      getPublishedStoreSettings(),
      getPublishedCategories(),
      getPublishedCollections(),
      getPublishedTaxonomy("author"),
      getPublishedContent("banner"),
    ]);
  const mainHero = sections.find(
    (section) => section.type === "hero" && section.title,
  );
  const authorNames = new Map(
    authors.map((author) => [author.id, author.name]),
  );
  return (
    <div className="storefront-home">
      {!mainHero && (
        <header className="container-shell storefront-shell content-section form-stack">
          <p className="eyebrow">Books & stationery</p>
          <h1>{store?.businessName || "Goody Verse"}</h1>
          {store?.tagline && <p className="lead">{store.tagline}</p>}
          <p>Explore the published catalog.</p>
          <div>
            <Link prefetch={false} className="button" href="/shop">
              Browse the shop
            </Link>
          </div>
        </header>
      )}
      {sections.map((section) => {
        const image = section.media.find(
          (item) => item.mediaAssetId === section.imageMediaId,
        );
        const Heading = section.id === mainHero?.id ? "h1" : "h2";
        return (
          <section
            key={section.id}
            className={
              section.type === "hero"
                ? "content-section home-hero"
                : "content-section"
            }
            aria-label={section.title || section.type}
          >
            <div className="container-shell storefront-shell form-stack">
              <div
                className={
                  section.type === "hero" || section.type === "editorial"
                    ? image
                      ? "home-feature"
                      : "form-stack"
                    : "section-heading"
                }
              >
                <div className="form-stack">
                  {section.eyebrow && (
                    <p className="eyebrow">{section.eyebrow}</p>
                  )}
                  {section.title && <Heading>{section.title}</Heading>}
                  {section.text && <p className="lead">{section.text}</p>}
                  <ContentBlocks
                    blocks={section.body}
                    images={section.media.map((item) => ({
                      ...item,
                      id: item.mediaAssetId,
                    }))}
                  />
                  {(section.type === "hero" ||
                    section.type === "editorial") && (
                    <div className="row hero-actions">
                      {section.ctaHref && section.ctaLabel && (
                        <div>
                          <Link
                            prefetch={false}
                            className="button"
                            href={section.ctaHref}
                          >
                            {section.ctaLabel}
                          </Link>
                        </div>
                      )}
                      {section.secondaryCtaHref &&
                        section.secondaryCtaLabel && (
                          <div>
                            <Link
                              prefetch={false}
                              className="button"
                              data-variant="outline"
                              href={section.secondaryCtaHref}
                            >
                              {section.secondaryCtaLabel}
                            </Link>
                          </div>
                        )}
                    </div>
                  )}
                </div>
                {section.type !== "hero" &&
                  section.type !== "editorial" &&
                  section.ctaHref &&
                  section.ctaLabel && (
                    <Link
                      prefetch={false}
                      className="section-action"
                      href={section.ctaHref}
                    >
                      {section.ctaLabel} <span aria-hidden="true">→</span>
                    </Link>
                  )}
                {image && (
                  <ImageWithFallback
                    src={"/api/media/" + image.mediaAssetId + "?rendition=1200"}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    focalX={image.focalX}
                    focalY={image.focalY}
                  />
                )}
              </div>
              {section.type === "products" && (
                <FeaturedProducts section={section} authors={authorNames} />
              )}
              {section.type === "categories" && (
                <div className="directory-grid home-directory-grid">
                  {section.categoryIds.flatMap((id) => {
                    const category = categories.find((item) => item.id === id);
                    if (!category) return [];
                    const picture = category.media.find(
                      (item) => item.mediaAssetId === category.imageMediaId,
                    );
                    return [
                      <article className="directory-card" key={id}>
                        {picture && (
                          <ImageWithFallback
                            src={
                              "/api/media/" +
                              picture.mediaAssetId +
                              "?rendition=720"
                            }
                            alt={picture.alt}
                            width={picture.width}
                            height={picture.height}
                            focalX={picture.focalX}
                            focalY={picture.focalY}
                          />
                        )}
                        <h3>
                          <Link
                            prefetch={false}
                            href={"/category/" + category.slug}
                          >
                            {category.name}
                          </Link>
                        </h3>
                      </article>,
                    ];
                  })}
                </div>
              )}
              {section.type === "collections" && (
                <div className="directory-grid home-directory-grid">
                  {section.collectionIds.flatMap((id) => {
                    const collection = collections.find(
                      (item) => item.id === id,
                    );
                    if (!collection) return [];
                    const picture = collection.media.find(
                      (item) => item.mediaAssetId === collection.imageMediaId,
                    );
                    return [
                      <article className="directory-card" key={id}>
                        {picture && (
                          <ImageWithFallback
                            src={
                              "/api/media/" +
                              picture.mediaAssetId +
                              "?rendition=720"
                            }
                            alt={picture.alt}
                            width={picture.width}
                            height={picture.height}
                            focalX={picture.focalX}
                            focalY={picture.focalY}
                          />
                        )}
                        <h3>
                          <Link
                            prefetch={false}
                            href={"/collections/" + collection.slug}
                          >
                            {collection.name}
                          </Link>
                        </h3>
                      </article>,
                    ];
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })}
      {banners.flatMap((banner) => {
        if (banner.kind !== "banner" || banner.placement !== "homepage")
          return [];
        const image = banner.media.find(
          (item) => item.mediaAssetId === banner.imageMediaId,
        );
        return [
          <section
            key={banner.id}
            className="container-shell storefront-shell content-section form-stack"
          >
            <h2>{banner.title}</h2>
            {banner.text && <p>{banner.text}</p>}
            {image && (
              <ImageWithFallback
                src={"/api/media/" + image.mediaAssetId + "?rendition=1200"}
                alt={image.alt}
                width={image.width}
                height={image.height}
                focalX={image.focalX}
                focalY={image.focalY}
              />
            )}
            {banner.linkUrl && (
              <Link prefetch={false} href={banner.linkUrl}>
                Explore {banner.title}
              </Link>
            )}
          </section>,
        ];
      })}
    </div>
  );
}
