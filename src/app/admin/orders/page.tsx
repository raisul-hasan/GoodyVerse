import { requireAdminPage } from "@/server/auth/admin-session";
import { listAdminOrders } from "@/server/orders/read";
import { orderListSchema } from "@/server/orders/schemas";
import { AdminOrderList } from "@/components/admin/order-list";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const actor = await requireAdminPage("orders.read"),
    parameters = await searchParams,
    parsed = orderListSchema.safeParse({
      page: parameters.page ? Number(parameters.page) : 1,
      ...(parameters.status ? { status: parameters.status } : {}),
    });
  const data = await listAdminOrders(
    actor.session.id,
    parsed.success ? parsed.data : {},
  );
  return <AdminOrderList data={data} />;
}
