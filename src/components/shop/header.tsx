import Link from "next/link";
import { brand } from "@/config/brand";
import { MobileMenu, NavigationList } from "./mobile-menu";
import { HeaderSearch } from "../ui/search-input";

export type NavigationLink = Readonly<{
  id?: string;
  parentId?: string | null;
  label: string;
  href: string;
}>;
export function Header({
  navigation = [],
  mobileNavigation = navigation,
  businessName = brand.name,
}: {
  navigation?: readonly NavigationLink[];
  mobileNavigation?: readonly NavigationLink[];
  businessName?: string;
}) {
  return (
    <header className="site-header">
      <div className="container-shell storefront-shell site-header-inner">
        <Link prefetch={false} className="wordmark" href="/">
          {businessName}
        </Link>
        {navigation.length > 0 && (
          <nav aria-label="Main navigation" className="desktop-navigation">
            <NavigationList items={navigation} />
          </nav>
        )}
        <div className="header-tools">
          <HeaderSearch />
          <MobileMenu items={mobileNavigation} />
        </div>
      </div>
    </header>
  );
}
