import {
  CatalogResults,
  type CatalogSearchParams,
} from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export const metadata = {
  title: "Sale — Goody Verse",
  description: "Published books and stationery with reduced option prices.",
};
export default async function SalePage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <>
      <header className="catalog-page-heading content-section">
        <div className="container-shell storefront-shell">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Sale" }]}
          />
          <h1>Sale</h1>
          <p>
            Books and stationery with reduced option prices. Choose an edition
            or option to check its current price and availability.
          </p>
        </div>
      </header>
      <div className="container-shell storefront-shell content-section">
        <CatalogResults
          pathname="/sale"
          searchParams={await searchParams}
          onSale
        />
      </div>
    </>
  );
}
