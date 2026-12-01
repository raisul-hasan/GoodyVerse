import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listProductDrafts } from "@/server/catalog/admin";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { Input } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import { formatDhakaDateTime } from "@/lib/dates";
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
      <header>
        <p className="eyebrow">Catalog</p>
        <h1>Products</h1>
        <p>
          Keep drafts private. Preview and publish when each product is ready.
        </p>
        <Link className="button" href="/admin/products/new">
          Add product
        </Link>
      </header>
      <form method="get" className="button-row">
        <label htmlFor="product-search">Find a title or SKU</label>
        <Input
          id="product-search"
          name="q"
          type="search"
          defaultValue={query}
          maxLength={200}
        />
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
            <Link key="title" href={"/admin/products/" + product.id}>
              {product.title || "Untitled draft"}
            </Link>,
            product.type,
            product.status,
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
