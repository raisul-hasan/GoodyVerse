import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listCmsDrafts } from "@/server/cms/admin";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatus } from "@/components/admin/admin-status";
export default async function PagesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const actor = await requireAdminPage("cms.read");
  const search = (await searchParams).q ?? "";
  const pages = await listCmsDrafts(actor.session.id, { kind: "page", search });
  return (
    <section className="form-stack">
      <AdminPageHeader
        eyebrow="Website content"
        title="Pages"
        description="Manage your About page, FAQ and policies. Draft edits stay private until published."
        actions={
          <Link className="button" href="/admin/content/pages/new">
            Add page
          </Link>
        }
      />
      <form method="get" className="button-row">
        <label htmlFor="page-search">Find a page title</label>
        <Input
          id="page-search"
          name="q"
          type="search"
          maxLength={200}
          defaultValue={search}
        />
        <Button type="submit" variant="outline">
          Search pages
        </Button>
      </form>
      <AdminDataTable
        caption="Editorial drafts and publications"
        columns={["Page", "Status", "Version"]}
        rows={pages.map((page) => ({
          id: page.id,
          cells: [
            <Link key="title" href={"/admin/content/pages/" + page.id}>
              {page.draft.kind === "page"
                ? page.draft.title || "Untitled draft"
                : "Content draft"}
            </Link>,
            <AdminStatus key="status" status={page.status} />,
            page.version,
          ],
        }))}
      />
      <p className="form-hint">
        Up to 100 matches. Narrow your title search for older pages. Application
        URLs such as /shop and /admin are reserved.
      </p>
    </section>
  );
}
