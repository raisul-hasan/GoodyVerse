import Link from "next/link";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getCmsEditorData, listCmsDrafts } from "@/server/cms/admin";
import { CmsEditor } from "@/components/admin/content-editor";
export default async function NavigationPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const actor = await requireAdminPage("cms.write");
  const query = await searchParams;
  const menus = await listCmsDrafts(actor.session.id, { kind: "navigation" });
  const id = query.edit ?? (query.new === "1" ? undefined : menus[0]?.id);
  const data = await getCmsEditorData(actor.session.id, {
    kind: "navigation",
    ...(id ? { id } : {}),
  });
  return (
    <div className="form-stack">
      <header>
        <p className="eyebrow">Site navigation</p>
        <h1>Menus</h1>
        <p>
          Keep separate header, mobile and footer menus. Save and preview before
          publication.
        </p>
        <Link href="/admin/content/navigation?new=1">Create a menu</Link>
      </header>
      <ul>
        {menus.map((menu) => (
          <li key={menu.id}>
            <Link href={"/admin/content/navigation?edit=" + menu.id}>
              {menu.draft.kind === "navigation"
                ? menu.draft.name || menu.draft.key
                : "Menu"}
            </Link>{" "}
            · {menu.status}
          </li>
        ))}
      </ul>
      <CmsEditor embedded key={id ?? "new"} kind="navigation" {...data} />
    </div>
  );
}
