"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { adminNavigation, currentAdminPage } from "@/lib/admin-navigation";
import { Drawer } from "../ui/drawer";
import { Button } from "../ui/button";
import { SignOutButton } from "./two-factor-form";

function NavigationLinks({
  pathname,
  emailPreview,
  onNavigate,
}: {
  pathname: string;
  emailPreview: boolean;
  onNavigate?: () => void;
}) {
  const active = currentAdminPage(pathname, emailPreview);
  return (
    <nav aria-label="Administration" className="admin-navigation-groups">
      {adminNavigation(emailPreview).map((group) => (
        <section className="admin-navigation-group" key={group.label}>
          <h2>{group.label}</h2>
          <ul>
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  prefetch={false}
                  href={item.href}
                  aria-current={active?.href === item.href ? "page" : undefined}
                  onNavigate={onNavigate}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
function MobileNavigation({
  pathname,
  emailPreview,
}: {
  pathname: string;
  emailPreview: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="admin-mobile-navigation">
      <Button
        ref={trigger}
        variant="outline"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        Admin menu
      </Button>
      <Drawer
        title="Admin navigation"
        open={open}
        onOpenChange={setOpen}
        returnFocusRef={trigger}
      >
        <NavigationLinks
          pathname={pathname}
          emailPreview={emailPreview}
          onNavigate={() => setOpen(false)}
        />
        <Link className="admin-storefront-link" prefetch={false} href="/">
          View storefront
        </Link>
      </Drawer>
    </div>
  );
}
export function AdminNavigation({
  name,
  emailPreview,
  children,
}: {
  name: string;
  emailPreview: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const active = currentAdminPage(pathname, emailPreview);
  return (
    <div className="admin-shell" data-admin-workspace="true">
      <aside className="admin-sidebar">
        <Link href="/admin" prefetch={false} className="admin-wordmark">
          Goody Verse<span>Shop workspace</span>
        </Link>
        <NavigationLinks pathname={pathname} emailPreview={emailPreview} />
        <Link href="/" prefetch={false} className="admin-storefront-link">
          View storefront
        </Link>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-topbar-context">
            <MobileNavigation
              key={pathname}
              pathname={pathname}
              emailPreview={emailPreview}
            />
            <div>
              <span className="admin-context-group">
                {active?.group ?? "Workspace"}
              </span>
              <p>{active?.label ?? "Administration"}</p>
            </div>
          </div>
          <div className="admin-topbar-account">
            <Link
              className="admin-mobile-activity"
              href="/admin/audit"
              prefetch={false}
            >
              Activity
            </Link>
            <span className="admin-account-name" title={name}>
              {name}
            </span>
            <SignOutButton />
          </div>
        </header>
        <nav className="admin-mobile-shortcuts" aria-label="Administration">
          <Link
            prefetch={false}
            href="/admin/products"
            aria-current={
              active?.href === "/admin/products" ? "page" : undefined
            }
          >
            Products
          </Link>
          <Link
            prefetch={false}
            href="/admin/collections"
            aria-current={
              active?.href === "/admin/collections" ? "page" : undefined
            }
          >
            Collections
          </Link>
        </nav>
        <div className="admin-content">{children}</div>
        <footer className="admin-workspace-footer">
          <span>Goody Verse administration</span>
          <Link href="/" prefetch={false}>
            View storefront
          </Link>
        </footer>
      </div>
    </div>
  );
}
