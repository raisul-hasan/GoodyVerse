import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "./two-factor-form";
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
        <Link href="/admin/products">Products</Link>
        <Link href="/admin/catalog">Authors & categories</Link>
        <Link href="/admin/collections">Collections</Link>
        <Link href="/admin/media">Images</Link>
        <Link href="/admin/inventory">Inventory</Link>
        <Link href="/admin/content/homepage">Homepage</Link>
        <Link href="/admin/content/pages">Pages</Link>
        <Link href="/admin/content/navigation">Menus</Link>
        <Link href="/admin/settings">Store settings</Link>
        <Link href="/admin/audit">Activity</Link>
        {emailPreview && (
          <Link prefetch={false} href="/admin/dev/auth-mail">
            Email preview
          </Link>
        )}
        <Link href="/">View storefront</Link>
      </nav>
      <div className="admin-content">{children}</div>
    </div>
  );
}
