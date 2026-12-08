import type { ReactNode } from "react";
import { AdminNavigation } from "./admin-navigation";
export function AdminShell({
  name,
  children,
  emailPreview = false,
}: {
  name: string;
  children: ReactNode;
  emailPreview?: boolean;
}) {
  return (
    <AdminNavigation
      name={name}
      emailPreview={emailPreview}
      catalogOnly={process.env.LAUNCH_MODE === "catalog"}
    >
      {children}
    </AdminNavigation>
  );
}
