import { requireAdminPage } from "@/server/auth/admin-session";
import { getCmsEditorData } from "@/server/cms/admin";
import { CmsEditor } from "@/components/admin/content-editor";
export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage("cms.write");
  const { id } = await params;
  const data = await getCmsEditorData(actor.session.id, {
    kind: "page",
    ...(id === "new" ? {} : { id }),
  });
  return <CmsEditor key={id} kind="page" {...data} />;
}
