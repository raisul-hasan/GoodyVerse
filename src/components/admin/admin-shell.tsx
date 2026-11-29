import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "./two-factor-form";
export function AdminShell({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="container-shell admin-shell">
      <header className="admin-bar">
        <div>
          <p className="eyebrow">Administration</p>
          <p>Signed in as {name}</p>
        </div>
        <SignOutButton />
      </header>
      <nav aria-label="Administration" className="admin-nav">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/audit">Activity</Link>
        <Link href="/">View storefront</Link>
      </nav>
      <div className="admin-content">{children}</div>
    </div>
  );
}
