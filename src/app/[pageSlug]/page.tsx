import { notFound } from "next/navigation";
import { getPublishedPage } from "@/server/cms/public";
import { ContentBlocks } from "@/components/shop/content-blocks";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ pageSlug: string }>;
}) {
  const { pageSlug } = await params;
  const page = await getPublishedPage(pageSlug);
  return page
    ? {
        title: page.seoTitle || page.title,
        ...(page.seoDescription ? { description: page.seoDescription } : {}),
      }
    : { title: "Page not found" };
}
export default async function EditorialPage({
  params,
}: {
  params: Promise<{ pageSlug: string }>;
}) {
  const { pageSlug } = await params;
  const page = await getPublishedPage(pageSlug);
  if (!page) notFound();
  return (
    <article className="container-shell storefront-shell content-section form-stack product-details">
      <header>
        <h1>{page.title}</h1>
      </header>
      <ContentBlocks
        blocks={page.body}
        images={page.media.map((image) => ({
          ...image,
          id: image.mediaAssetId,
        }))}
      />
    </article>
  );
}
