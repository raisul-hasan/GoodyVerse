import Link from "next/link";
import { brand } from "@/config/brand";
import type { NavigationLink } from "./header";
import { NavigationList } from "./mobile-menu";

export function Footer({
  navigation = [],
  address,
  phone,
  businessName = brand.name,
  tagline,
  email,
  hours,
  socialLinks = [],
}: {
  navigation?: readonly NavigationLink[];
  address?: string;
  phone?: string;
  businessName?: string;
  tagline?: string;
  email?: string;
  hours?: string;
  socialLinks?: readonly { label: string; href: string }[];
}) {
  return (
    <footer className="site-footer">
      <div className="container-shell stack">
        <p className="wordmark">{businessName}</p>
        {tagline && <p className="muted">{tagline}</p>}
        {address && <p>{address}</p>}
        {phone && <p>{phone}</p>}
        {email && <p>{email}</p>}
        {hours && <p className="preserve-lines">{hours}</p>}
        {navigation.length > 0 && (
          <nav aria-label="Footer navigation" className="row">
            <NavigationList items={navigation} />
          </nav>
        )}
        {socialLinks.length > 0 && (
          <nav aria-label="Social links" className="row">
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
        <p className="form-hint">Catalog preview. Ordering will open later.</p>
      </div>
    </footer>
  );
}
