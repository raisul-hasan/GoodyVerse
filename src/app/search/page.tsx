import {
  CatalogResults,
  type CatalogSearchParams,
} from "@/components/shop/product-card";
import { SearchInput } from "@/components/ui/search-input";
export const metadata = { title: "Search — Goody Verse" };
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const query = await searchParams;
  const term = typeof query.q === "string" ? query.q : "";
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header>
        <h1>Search</h1>
        <p>Find a title, author or ISBN in the published catalog.</p>
      </header>
      <SearchInput
        id="catalog-search"
        label="Search this catalog"
        defaultValue={term}
      />
      {term.trim() || Array.isArray(query.q) ? (
        <CatalogResults pathname="/search" searchParams={query} />
      ) : (
        <p className="muted">
          Enter a search to see matching books and stationery.
        </p>
      )}
    </div>
  );
}
