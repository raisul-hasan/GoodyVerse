import { OrderLookup } from "@/components/shop/order-lookup";
export const metadata = {
  title: "Track your order - Goody Verse",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <h1>Track your order</h1>
      <OrderLookup />
    </div>
  );
}
