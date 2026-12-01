import { requireAdminPage } from "@/server/auth/admin-session";
import { NewProductForm } from "@/components/admin/product-editor";
export default async function NewProductPage() {
  await requireAdminPage("catalog.create");
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Catalog</p>
        <h1>Add a product</h1>
      </header>
      <NewProductForm />
    </section>
  );
}
