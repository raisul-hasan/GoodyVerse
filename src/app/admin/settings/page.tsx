import { requireAdminPage } from "@/server/auth/admin-session";
import { getCmsEditorData, listCmsDrafts } from "@/server/cms/admin";
import { CmsEditor } from "@/components/admin/content-editor";
export default async function SettingsPage() {
  const actor = await requireAdminPage("settings.write");
  const records = await listCmsDrafts(actor.session.id, { kind: "settings" });
  const id = records[0]?.id;
  const data = await getCmsEditorData(actor.session.id, {
    kind: "settings",
    ...(id ? { id } : {}),
  });
  return <CmsEditor key={id ?? "new"} kind="settings" {...data} />;
}
