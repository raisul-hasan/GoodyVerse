import Link from "next/link";
import { brand } from "@/config/brand";
import type { NavigationLink } from "./header";

export function Footer({
  navigation = [],
  address,
  phone,
}: {
  navigation?: readonly NavigationLink[];
  address?: string;
  phone?: string;
}) {
  return (
    <footer className="site-footer">
      <div className="container-shell stack">
        <p className="wordmark">{brand.name}</p>
        <p className="muted">{brand.tagline}</p>
        {address && <p>{address}</p>}
        {phone && <p>{phone}</p>}
        {navigation.length > 0 && (
          <nav aria-label="Footer navigation" className="row">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}
