import { requireAdminPage } from "@/server/auth/admin-session";
import { listTaxonomyDrafts } from "@/server/catalog/taxonomy";
import { listMedia } from "@/server/media/service";
import { TaxonomyEditor } from "@/components/admin/taxonomy-editor";
export default async function CatalogPage() {
  const actor = await requireAdminPage("taxonomy.read");
  const [items, media] = await Promise.all([
    listTaxonomyDrafts(actor.session.id),
    listMedia(actor.session.id),
  ]);
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Catalog organization</p>
        <h1>Authors, categories and tags</h1>
        <p>
          Save private drafts, then publish the items you want to use in the
          public catalog.
        </p>
      </header>
      {(["author", "category", "tag"] as const).map((kind) => (
        <details key={kind} className="editor-card">
          <summary>Add {kind}</summary>
          <TaxonomyEditor
            kind={kind}
            categories={items.categories}
            media={media}
          />
        </details>
      ))}
      {(
        [
          { kind: "author", rows: items.authors },
          { kind: "category", rows: items.categories },
          { kind: "tag", rows: items.tags },
        ] as const
      ).map((group) => (
        <section key={group.kind} className="form-stack">
          <h2>
            {group.kind === "category"
              ? "Categories"
              : group.kind === "author"
                ? "Authors"
                : "Tags"}
          </h2>
          {group.rows.length === 0 ? (
            <p className="form-hint">
              No {group.kind === "category" ? "categories" : group.kind + "s"}{" "}
              entered yet.
            </p>
          ) : (
            group.rows.map((row) => (
              <details key={row.id} className="editor-card">
                <summary>
                  {row.name || "Unnamed draft"} · {row.status}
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
      ))}
    </section>
  );
}
