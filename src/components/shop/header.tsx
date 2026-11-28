import Link from "next/link";
import { brand } from "@/config/brand";

export type NavigationLink = Readonly<{ label: string; href: string }>;
export function Header({
  navigation = [],
}: {
  navigation?: readonly NavigationLink[];
}) {
  return (
    <header className="site-header">
      <div className="container-shell site-header-inner">
        <Link className="wordmark" href="/">
          {brand.name}
        </Link>
        {navigation.length > 0 && (
          <nav aria-label="Main navigation" className="row">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
