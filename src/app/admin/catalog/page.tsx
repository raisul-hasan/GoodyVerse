import { requireAdminPage } from "@/server/auth/admin-session";
import { listTaxonomyDrafts } from "@/server/catalog/taxonomy";
import { listMedia } from "@/server/media/service";
import {
  TaxonomyEditor,
  CatalogSections,
} from "@/components/admin/taxonomy-editor";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatus } from "@/components/admin/admin-status";
export default async function CatalogPage() {
  const actor = await requireAdminPage("taxonomy.read");
  const [items, media] = await Promise.all([
    listTaxonomyDrafts(actor.session.id),
    listMedia(actor.session.id),
  ]);
  return (
    <section className="form-stack">
      <AdminPageHeader
        eyebrow="Catalog organization"
        title="Authors, categories and tags"
        description="Organize your products. Publish these records before selecting them in a product."
      />
      <CatalogSections
        items={(
          [
            { kind: "author", rows: items.authors },
            { kind: "category", rows: items.categories },
            { kind: "tag", rows: items.tags },
          ] as const
        ).map((group) => ({
          id: group.kind,
          label:
            group.kind === "category"
              ? "Categories"
              : group.kind === "author"
                ? "Authors"
                : "Tags",
          content: (
            <section key={group.kind} className="admin-catalog-group">
              <header>
                <h2>
                  {group.kind === "category"
                    ? "Categories"
                    : group.kind === "author"
                      ? "Authors"
                      : "Tags"}
                </h2>
                <span className="form-hint">
                  {group.rows.length} saved records
                </span>
              </header>
              <details className="editor-card">
                <summary>Add {group.kind}</summary>
                <TaxonomyEditor
                  kind={group.kind}
                  categories={items.categories}
                  media={media}
                />
              </details>
              {group.rows.length === 0 ? (
                <p className="form-hint">
                  No{" "}
                  {group.kind === "category" ? "categories" : group.kind + "s"}{" "}
                  entered yet.
                </p>
              ) : (
                group.rows.map((row) => (
                  <details key={row.id} className="editor-card">
                    <summary className="admin-catalog-summary">
                      <span>{row.name || "Unnamed draft"}</span>
                      <AdminStatus status={row.status} />
                    </summary>
                    <TaxonomyEditor
                      key={row.version}
                      kind={group.kind}
                      initial={row.draft}
                      version={row.version}
                      status={row.status}
                      categories={items.categories}
                      media={media}
                    />
                  </details>
                ))
              )}
            </section>
          ),
        }))}
      />
    </section>
  );
}
