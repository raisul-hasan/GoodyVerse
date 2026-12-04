import {
  CatalogResults,
  type CatalogSearchParams,
} from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export const metadata = {
  title: "Shop — Goody Verse",
  description: "Browse published books and stationery from Goody Verse.",
};
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <>
      <header className="catalog-page-heading content-section">
        <div className="container-shell storefront-shell">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Shop" }]}
          />
          <h1>Shop</h1>
          <p>Explore the catalog. Online ordering is not available yet.</p>
        </div>
      </header>
      <div className="container-shell storefront-shell content-section">
        <CatalogResults pathname="/shop" searchParams={await searchParams} />
      </div>
    </>
  );
}
