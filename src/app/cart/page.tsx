import { CartView } from "@/components/shop/cart-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export const metadata = {
  title: "Your cart - Goody Verse",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header className="form-stack">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Your cart" }]}
        />
        <h1>Your cart</h1>
      </header>
      <CartView />
    </div>
  );
}
