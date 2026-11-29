import type { ReactNode } from "react";
import { requireAdminPage } from "@/server/auth/admin-session";
import { AdminShell } from "@/components/admin/admin-shell";
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await requireAdminPage("catalog.read");
  return <AdminShell name={actor.user.name}>{children}</AdminShell>;
}
