import { CheckoutForm } from "@/components/shop/checkout-form";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
export const metadata = {
  title: "Checkout - Goody Verse",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout" },
        ]}
      />
      <h1>Checkout</h1>
      <CheckoutForm />
    </div>
  );
}
