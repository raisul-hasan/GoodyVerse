import { FavoritesView } from "@/components/shop/favorites-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export const metadata = {
  title: "Your favorites - Goody Verse",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header className="form-stack">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Your favorites" }]}
        />
        <h1>Your favorites</h1>
        <p>Books and stationery you saved for later.</p>
      </header>
      <FavoritesView />
    </div>
  );
}
