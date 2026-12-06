import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { getDatabase } from "@/server/db/client";
import { resolveOrderAuthority } from "@/server/orders/access";
import { readOrder } from "@/server/orders/read";
import { CommerceError } from "@/server/commerce/policy";
import { OrderDetailView } from "@/components/customer/order-detail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authority = await resolveOrderAuthority(
    new Headers(await headers()),
    getDatabase(),
  );
  if (authority.kind !== "customer") redirect("/sign-in");
  let order;
  try {
    order = await readOrder(authority, { id: (await params).id });
  } catch (error) {
    if (error instanceof CommerceError && error.status < 500) notFound();
    throw error;
  }
  return (
    <OrderDetailView
      key={`${order.id}:${order.version}`}
      order={order}
      allowCancel
    />
  );
}
