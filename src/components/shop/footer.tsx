import Link from "next/link";
import { brand } from "@/config/brand";
import type { NavigationLink } from "./header";
import { NavigationList } from "./mobile-menu";

export function Footer({
  navigation,
  address,
  phone,
  businessName = brand.name,
  tagline,
  email,
  hours,
  socialLinks = [],
  orderingOpen = false,
}: {
  navigation?: readonly NavigationLink[];
  address?: string;
  phone?: string;
  businessName?: string;
  tagline?: string;
  email?: string;
  hours?: string;
  socialLinks?: readonly { label: string; href: string }[];
  orderingOpen?: boolean;
}) {
  const items = navigation ?? [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Categories", href: "/category" },
    { label: "Sale", href: "/sale" },
    { label: "Collections", href: "/collections" },
  ];
  const groups = items.filter((item) => !item.parentId);
  const hasGroups = groups.some(
    (item) => item.id && items.some((child) => child.parentId === item.id),
  );
  return (
    <footer className="site-footer">
      <div className="container-shell storefront-shell">
        <div className="footer-grid">
          <div className="footer-brand">
            <p className="wordmark">{businessName}</p>
            {tagline && <p className="muted">{tagline}</p>}
          </div>
          {items.length > 0 && (
            <nav aria-label="Footer navigation" className="footer-links">
              {hasGroups ? (
                groups.map((group) => (
                  <section key={group.id ?? group.href}>
                    <h2>
                      <Link prefetch={false} href={group.href}>
                        {group.label}
                      </Link>
                    </h2>
                    {group.id && (
                      <NavigationList items={items} parentId={group.id} />
                    )}
                  </section>
                ))
              ) : (
                <section>
                  <h2>Explore</h2>
                  <NavigationList items={items} />
                </section>
              )}
            </nav>
          )}
          {(address || phone || email || hours) && (
            <section className="footer-contact">
              <h2>Visit &amp; contact</h2>
              {address && <p>{address}</p>}
              {phone && <p>{phone}</p>}
              {email && <p>{email}</p>}
              {hours && <p className="preserve-lines">{hours}</p>}
            </section>
          )}
          {socialLinks.length > 0 && (
            <nav aria-label="Social links" className="footer-social">
              <h2>Follow us</h2>
              {socialLinks.map((link) => (
                <Link
                  prefetch={false}
                  href={link.href}
                  key={link.href}
                  rel="noreferrer"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="footer-bottom">
          <p className="form-hint">
            {orderingOpen
              ? "Cash on delivery is available for eligible delivery areas."
              : "New orders are currently unavailable."}
          </p>
          <p className="form-hint">{businessName}</p>
        </div>
      </div>
    </footer>
  );
}
