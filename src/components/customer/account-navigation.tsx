"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CustomerSignOutButton } from "./sign-out-button";
export function AccountNavigation({
  name,
  memberSince,
}: {
  name: string;
  memberSince: string;
}) {
  const pathname = usePathname();
  return (
    <aside className="account-sidebar">
      <header>
        <span className="account-initial" aria-hidden="true">
          {name.trim().slice(0, 1).toUpperCase()}
        </span>
        <div>
          <strong>{name}</strong>
          <p className="form-hint">
            Member since{" "}
            {new Intl.DateTimeFormat("en-GB", {
              timeZone: "Asia/Dhaka",
              year: "numeric",
            }).format(new Date(memberSince))}
          </p>
        </div>
      </header>
      <nav aria-label="Your account">
        <ul>
          {[
            { label: "Overview", href: "/account" },
            { label: "Orders", href: "/account/orders" },
            { label: "Favorites", href: "/favorites" },
            { label: "Addresses", href: "/account/addresses" },
          ].map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                prefetch={false}
                aria-current={
                  (
                    link.href === "/account"
                      ? pathname === link.href
                      : pathname.startsWith(link.href)
                  )
                    ? "page"
                    : undefined
                }
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <CustomerSignOutButton />
    </aside>
  );
}
