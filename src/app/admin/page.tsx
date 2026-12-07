import { requireAdminPage } from "@/server/auth/admin-session";
import { getCatalogSummary } from "@/server/catalog/admin";
import { AdminOverview as Overview } from "@/components/admin/admin-overview";
export const metadata = { title: "Admin overview — Goody Verse" };
export default async function AdminOverview() {
  const actor = await requireAdminPage("catalog.read");
  const { products, drafts, media } = await getCatalogSummary(actor.session.id);
  return <Overview products={products} drafts={drafts} media={media} />;
}
