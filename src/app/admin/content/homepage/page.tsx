import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getCmsEditorData, listCmsDrafts } from "@/server/cms/admin";
import { CmsEditor } from "@/components/admin/content-editor";
import { AdminStatus } from "@/components/admin/admin-status";
import { Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
export default async function HomepageEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kind?: string; q?: string }>;
}) {
  const actor = await requireAdminPage("cms.write");
  const query = await searchParams;
  const kind = query.kind === "banner" ? "banner" : "homepage";
  const [sections, banners, data] = await Promise.all([
    listCmsDrafts(actor.session.id, {
      kind: "homepage",
      search: query.q ?? "",
    }),
    listCmsDrafts(actor.session.id, { kind: "banner", search: query.q ?? "" }),
    getCmsEditorData(actor.session.id, {
      kind,
      ...(query.edit ? { id: query.edit } : {}),
    }),
  ]);
  return (
    <div className="form-stack">
      <header>
        <p className="eyebrow">Content management</p>
        <h1>Homepage and announcements</h1>
        <div className="button-row">
          <Link prefetch={false} href="/admin/content/homepage">
            New homepage section
          </Link>
          <Link prefetch={false} href="/admin/content/homepage?kind=banner">
            New announcement or banner
          </Link>
        </div>
      </header>
      <div className="admin-cms-workspace">
        <aside
          className="admin-cms-records form-stack"
          aria-label="Saved homepage content"
        >
          <h2>Saved sections</h2>
          <form method="get" className="form-stack">
            <label htmlFor="section-search">
              Find a section key or banner title
            </label>
            <Input
              id="section-search"
              type="search"
              name="q"
              maxLength={200}
              defaultValue={query.q ?? ""}
            />
            <Button variant="outline" type="submit">
              Search content
            </Button>
          </form>
          <ul className="admin-record-list">
            {[...sections, ...banners].map((row) => (
              <li key={row.id}>
                <Link
                  prefetch={false}
                  href={
                    "/admin/content/homepage?kind=" +
                    row.draft.kind +
                    "&edit=" +
                    row.id
                  }
                >
                  {"title" in row.draft
                    ? row.draft.title || "Untitled draft"
                    : "Content draft"}
                </Link>
                <p className="form-hint">
                  {row.draft.kind === "homepage" ? row.draft.type : "banner"} ·
                  Version {row.version}
                </p>
                <AdminStatus status={row.status} />
              </li>
            ))}
          </ul>
          {sections.length + banners.length === 0 && (
            <p className="form-hint">
              No saved content matches. Start a section or change your search.
            </p>
          )}
          <p className="form-hint">
            Up to 100 matches of each type. Section sort order takes effect on
            publication. Archive hides a section; scheduling is not enabled in
            this batch.
          </p>
        </aside>
        <CmsEditor
          embedded
          key={kind + ":" + (query.edit ?? "new")}
          kind={kind}
          {...data}
        />
      </div>
    </div>
  );
}
