import { requireAdminPage } from "@/server/auth/admin-session";
import { getCommerceEditor } from "@/server/commerce/settings";
import { commerceReadiness } from "@/server/commerce/readiness";
import { CommerceSettingsEditor } from "@/components/admin/commerce-settings-editor";
export default async function CommercePage() {
  const actor = await requireAdminPage("commerce.read");
  const initial = {
    editor: await getCommerceEditor(actor.session.id),
    readiness: await commerceReadiness(),
  };
  return <CommerceSettingsEditor initial={initial} />;
}
