import {
  CatalogResults,
  type CatalogSearchParams,
} from "@/components/shop/product-card";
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
    <div className="container-shell content-section form-stack">
      <header>
        <p className="eyebrow">Books & stationery</p>
        <h1>Shop</h1>
        <p>Explore the catalog. Online ordering is not available yet.</p>
      </header>
      <CatalogResults pathname="/shop" searchParams={await searchParams} />
    </div>
  );
}
