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
        <Link prefetch={false} href="/admin">
          Overview
        </Link>
        <Link prefetch={false} href="/admin/products">
          Products
        </Link>
        <Link prefetch={false} href="/admin/catalog">
          Authors & categories
        </Link>
        <Link prefetch={false} href="/admin/collections">
          Collections
        </Link>
        <Link prefetch={false} href="/admin/media">
          Images
        </Link>
        <Link prefetch={false} href="/admin/inventory">
          Inventory
        </Link>
        <Link prefetch={false} href="/admin/commerce">
          Checkout policy
        </Link>
        <Link prefetch={false} href="/admin/delivery">
          Delivery zones
        </Link>
        <Link prefetch={false} href="/admin/orders">
          Orders
        </Link>
        <Link prefetch={false} href="/admin/content/homepage">
          Homepage
        </Link>
        <Link prefetch={false} href="/admin/content/pages">
          Pages
        </Link>
        <Link prefetch={false} href="/admin/content/navigation">
          Menus
        </Link>
        <Link prefetch={false} href="/admin/settings">
          Store settings
        </Link>
        <Link prefetch={false} href="/admin/audit">
          Activity
        </Link>
        {emailPreview && (
          <Link prefetch={false} href="/admin/dev/auth-mail">
            Email preview
          </Link>
        )}
        <Link prefetch={false} href="/">
          View storefront
        </Link>
      </nav>
      <div className="admin-content">{children}</div>
    </div>
  );
}
