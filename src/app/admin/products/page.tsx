import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listProductDrafts } from "@/server/catalog/admin";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { formatDhakaDateTime } from "@/lib/dates";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminStatus } from "@/components/admin/admin-status";
import { FormField } from "@/components/ui/form-field";
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const actor = await requireAdminPage("catalog.read");
  const query = (await searchParams).q ?? "";
  const products = await listProductDrafts(actor.session.id, query);
  return (
    <section className="form-stack">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Products"
        description="Manage your books and stationery. Save edits privately, then publish when you are ready."
        actions={
          <Link prefetch={false} className="button" href="/admin/products/new">
            Add product
          </Link>
        }
      />
      <form method="get" className="admin-toolbar">
        <FormField id="product-search" label="Find a title or SKU">
          <Input
            id="product-search"
            name="q"
            type="search"
            defaultValue={query}
            maxLength={200}
          />
        </FormField>
        <Button type="submit" variant="outline">
          Search products
        </Button>
      </form>
      <AdminDataTable
        caption="Product drafts and publications"
        columns={["Product", "Type", "Status", "Variants", "Updated"]}
        rows={products.map((product) => ({
          id: product.id,
          cells: [
            <Link
              prefetch={false}
              key="title"
              href={"/admin/products/" + product.id}
            >
              {product.title || "Untitled draft"}
            </Link>,
            product.type,
            <AdminStatus key="status" status={product.status} />,
            product._count.variants,
            formatDhakaDateTime(product.updatedAt),
          ],
        }))}
      />
      <p className="form-hint">
        Showing up to 100 matches. Narrow your search to find older records.
      </p>
    </section>
  );
}
