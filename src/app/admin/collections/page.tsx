import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listCollectionDrafts } from "@/server/catalog/collections";
import { NewCollectionForm } from "@/components/admin/collection-editor";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { formatDhakaDateTime } from "@/lib/dates";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatus } from "@/components/admin/admin-status";
export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const actor = await requireAdminPage("collection.read");
  const query = (await searchParams).q ?? "";
  const collections = await listCollectionDrafts(actor.session.id, query);
  return (
    <section className="form-stack">
      <AdminPageHeader
        eyebrow="Merchandising"
        title="Collections"
        description="Bring products together with a story and a cover. Choose their order, preview and publish."
      />
      <NewCollectionForm />
      <form method="get" className="button-row">
        <label htmlFor="collection-search">Find a collection</label>
        <Input
          id="collection-search"
          name="q"
          type="search"
          maxLength={200}
          defaultValue={query}
        />
        <Button type="submit" variant="outline">
          Search collections
        </Button>
      </form>
      <AdminDataTable
        caption="Collection drafts and publications"
        columns={["Collection", "Status", "Updated"]}
        rows={collections.map((collection) => ({
          id: collection.id,
          cells: [
            <Link key="name" href={"/admin/collections/" + collection.id}>
              {collection.name}
            </Link>,
            <AdminStatus key="status" status={collection.status} />,
            formatDhakaDateTime(collection.updatedAt),
          ],
        }))}
      />
      <p className="form-hint">
        Showing up to 100 matches. Narrow your search to find older records.
      </p>
    </section>
  );
}
