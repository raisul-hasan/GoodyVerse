import { notFound } from "next/navigation";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getTaxonomyDraft } from "@/server/catalog/taxonomy";
import { ContentBlocks } from "@/components/shop/content-blocks";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { cmsKindSchema } from "@/server/cms/schemas";
import { getCmsPreview, getCmsReferenceChoices } from "@/server/cms/admin";
import Link from "next/link";
export default async function ContentPreviewPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  const cmsKind = cmsKindSchema.safeParse(type);
  if (cmsKind.success) {
    const actor = await requireAdminPage(
      cmsKind.data === "settings" ? "settings.read" : "cms.preview",
    );
    const { draft, version } = await getCmsPreview(actor.session.id, {
      kind: cmsKind.data,
      id,
    });
    const cover =
      "imageMediaId" in draft
        ? draft.media.find((item) => item.mediaAssetId === draft.imageMediaId)
        : null;
    const references =
      draft.kind === "homepage"
        ? (
            await Promise.all([
              draft.productIds.length
                ? getCmsReferenceChoices(actor.session.id, {
                    resource: "product",
                    ids: draft.productIds,
                  })
                : [],
              draft.categoryIds.length
                ? getCmsReferenceChoices(actor.session.id, {
                    resource: "category",
                    ids: draft.categoryIds,
                  })
                : [],
              draft.collectionIds.length
                ? getCmsReferenceChoices(actor.session.id, {
                    resource: "collection",
                    ids: draft.collectionIds,
                  })
                : [],
            ])
          ).flat()
        : [];
    const ids =
      draft.kind === "homepage"
        ? [...draft.productIds, ...draft.categoryIds, ...draft.collectionIds]
        : [];
    const title =
      "title" in draft
        ? draft.title
        : draft.kind === "settings"
          ? draft.businessName
          : draft.name;
    return (
      <section className="form-stack">
        <p className="eyebrow">Private saved content preview</p>
        {draft.kind === "homepage" && draft.eyebrow && (
          <p className="eyebrow">{draft.eyebrow}</p>
        )}
        <h1>{title || "Untitled saved draft"}</h1>
        <p>
          Saved version {version}. Only an assured administrator can view this
          content.
        </p>
        {cover && (
          <ImageWithFallback
            src={
              "/api/media/" + cover.mediaAssetId + "?preview=1&rendition=1200"
            }
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            focalX={cover.focalX}
            focalY={cover.focalY}
          />
        )}
        {"text" in draft && draft.text && <p>{draft.text}</p>}
        {"body" in draft && (
          <ContentBlocks
            blocks={draft.body}
            images={draft.media.map((item) => ({
              ...item,
              id: item.mediaAssetId,
            }))}
            preview
          />
        )}
        {draft.kind === "homepage" && (
          <>
            <p>
              Section: {draft.type} · Order: {draft.sortOrder}
            </p>
            {draft.ctaHref && (
              <Link className="button" href={draft.ctaHref}>
                {draft.ctaLabel}
              </Link>
            )}
            {draft.secondaryCtaHref && (
              <Link
                prefetch={false}
                className="button"
                data-variant="outline"
                href={draft.secondaryCtaHref}
              >
                {draft.secondaryCtaLabel}
              </Link>
            )}
            <ol>
              {ids.map((selectedId) => (
                <li key={selectedId}>
                  {references.find((item) => item.id === selectedId)?.label ||
                    "Unavailable selected item"}
                </li>
              ))}
            </ol>
          </>
        )}
        {draft.kind === "navigation" && (
          <ol>
            {draft.items
              .filter((item) => item.isActive)
              .map((item) => (
                <li key={item.id}>
                  <Link href={item.href}>{item.label}</Link>
                  {item.parentId && " (nested link)"}
                </li>
              ))}
          </ol>
        )}
        {draft.kind === "banner" && draft.linkUrl && (
          <Link href={draft.linkUrl}>Banner destination</Link>
        )}
        {draft.kind === "settings" && (
          <>
            <p>{draft.tagline}</p>
            <address>{draft.address}</address>
            <p>{draft.phone}</p>
            <p>{draft.email}</p>
            <p>{draft.hours}</p>
            <ul>
              {draft.socialLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    );
  }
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
