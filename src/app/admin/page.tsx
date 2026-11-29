import { requireAdminPage } from "@/server/auth/admin-session";
import { getCatalogSummary } from "@/server/catalog/admin";
export const metadata = { title: "Admin overview — Goody Verse" };
export default async function AdminOverview() {
  const actor = await requireAdminPage("catalog.read");
  const { products, drafts, media } = await getCatalogSummary(actor.session.id);
  return (
    <section>
      <h1>Shop administration</h1>
      <p>Your secure admin account is ready.</p>
      <dl className="admin-counts">
        <div>
          <dt>Products</dt>
          <dd>{products}</dd>
        </div>
        <div>
          <dt>Draft products</dt>
          <dd>{drafts}</dd>
        </div>
        <div>
          <dt>Ready images</dt>
          <dd>{media}</dd>
        </div>
      </dl>
      {products === 0 && (
        <p>
          No products have been entered yet. Catalog entry and publication are
          the next checkpoint in this development build.
        </p>
      )}
    </section>
  );
}
