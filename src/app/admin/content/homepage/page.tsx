import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getCmsEditorData, listCmsDrafts } from "@/server/cms/admin";
import { CmsEditor } from "@/components/admin/content-editor";
import { AdminDataTable } from "@/components/admin/admin-data-table";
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
        <h2>Homepage and announcements</h2>
        <div className="button-row">
          <Link href="/admin/content/homepage">New homepage section</Link>
          <Link href="/admin/content/homepage?kind=banner">
            New announcement or banner
          </Link>
        </div>
      </header>
      <form method="get" className="button-row">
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
      <AdminDataTable
        caption="Homepage sections and announcements"
        columns={["Content", "Type", "Status", "Version"]}
        rows={[...sections, ...banners].map((row) => ({
          id: row.id,
          cells: [
            <Link
              key="title"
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
            </Link>,
            row.draft.kind === "homepage" ? row.draft.type : "banner",
            row.status,
            row.version,
          ],
        }))}
      />
      <p className="form-hint">
        Up to 100 matches of each type. Section sort order takes effect on
        publication. Archive hides a section; scheduling is not enabled in this
        batch.
      </p>
      <CmsEditor
        key={kind + ":" + (query.edit ?? "new")}
        kind={kind}
        {...data}
      />
    </div>
  );
}
