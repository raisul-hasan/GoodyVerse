import { notFound } from "next/navigation";
import { requireAdminPage } from "@/server/auth/admin-session";
import { readAdminOrder } from "@/server/orders/read";
import { CommerceError } from "@/server/commerce/policy";
import { AdminOrderEditor } from "@/components/admin/order-editor";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage("orders.read");
  let initial;
  try {
    initial = await readAdminOrder(actor.session.id, { id: (await params).id });
  } catch (error) {
    if (error instanceof CommerceError && error.status < 500) notFound();
    throw error;
  }
  return <AdminOrderEditor key={initial.id} initial={initial} />;
}
