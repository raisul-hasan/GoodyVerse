import { requireAdminPage } from "@/server/auth/admin-session";
import { getDeliveryEditor } from "@/server/delivery/admin";
import { DeliveryEditor } from "@/components/admin/delivery-editor";
export default async function DeliveryPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const actor = await requireAdminPage("delivery.read");
  const parameters = await searchParams;
  const initial = await getDeliveryEditor(
    actor.session.id,
    parameters.edit ?? null,
  );
  return <DeliveryEditor key={initial.id ?? "new"} initial={initial} />;
}
