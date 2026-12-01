import "server-only";
import { revalidatePath } from "next/cache";

export function revalidateCatalog() {
  for (const path of ["/", "/shop", "/search", "/category", "/collections"])
    revalidatePath(path);
  for (const path of [
    "/product/[slug]",
    "/category/[slug]",
    "/collections/[slug]",
  ])
    revalidatePath(path, "page");
}
export function revalidateAdminCatalog(id?: string) {
  for (const path of [
    "/admin",
    "/admin/products",
    "/admin/catalog",
    "/admin/collections",
    "/admin/media",
    "/admin/inventory",
    "/admin/audit",
    "/admin/content/homepage",
    "/admin/content/pages",
    "/admin/content/navigation",
    "/admin/settings",
  ])
    revalidatePath(path);
  if (id) revalidatePath("/admin/products/" + id);
  revalidatePath("/admin/collections/[id]", "page");
  revalidatePath("/admin/content/pages/[id]", "page");
}
export function revalidateContent() {
  revalidatePath("/", "layout");
  revalidatePath("/[pageSlug]", "page");
}
