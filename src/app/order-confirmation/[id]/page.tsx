import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDatabase } from "@/server/db/client";
import { resolveOrderAuthority } from "@/server/orders/access";
import { readOrder } from "@/server/orders/read";
import { CommerceError } from "@/server/commerce/policy";
import { OrderConfirmation } from "@/components/shop/order-confirmation";
export const metadata = {
  title: "Your order - Goody Verse",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let order;
  try {
    const authority = await resolveOrderAuthority(
      new Headers(await headers()),
      getDatabase(),
    );
    order = await readOrder(authority, { id });
  } catch (error) {
    if (
      error instanceof CommerceError &&
      [400, 401, 403, 404].includes(error.status)
    )
      notFound();
    throw error;
  }
  return (
    <div className="container-shell storefront-shell content-section">
      <OrderConfirmation order={order} />
    </div>
  );
}
