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
    <div className="container-shell content-section form-stack">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Sale" }]} />
      <header>
        <h1>Sale</h1>
        <p>
          Books and stationery with reduced option prices. Choose an edition or
          option to check its current price and availability.
        </p>
      </header>
      <CatalogResults
        pathname="/sale"
        searchParams={await searchParams}
        onSale
      />
    </div>
  );
}
