import { SharedFavoritesView } from "@/components/shop/shared-favorites-view";
import { shoppingEnabled } from "@/server/config/env";
export const metadata = {
  title: "Shared favorites - Goody Verse",
  robots: { index: false, follow: false },
};
export default function SharedPage() {
  return (
    <section className="container-shell storefront-shell content-section form-stack">
      <h1>Shared favorites</h1>
      <p>This list is read-only. Any cart additions go to your own cart.</p>
      {shoppingEnabled() ? (
        <SharedFavoritesView />
      ) : (
        <p role="status">Shopping is temporarily unavailable.</p>
      )}
    </section>
  );
}
