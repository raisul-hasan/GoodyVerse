import Link from "next/link";
import { brand } from "@/config/brand";
import { MobileMenu, NavigationList } from "./mobile-menu";
import { HeaderSearch } from "../ui/search-input";
import { customerAccountsEnabled, shoppingEnabled } from "@/server/config/env";

import { ShoppingUtilities } from "./shopping-utilities";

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
          <ShoppingUtilities kind="favorites" />
          {customerAccountsEnabled() && (
            <Link
              prefetch={false}
              href="/account"
              className="button icon-button header-account"
              data-variant="ghost"
              aria-label="Your account"
            >
              <svg
                className="ui-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
              </svg>
            </Link>
          )}
          <ShoppingUtilities kind="cart" />
          <MobileMenu
            items={mobileNavigation}
            accountAvailable={customerAccountsEnabled()}
            shoppingAvailable={shoppingEnabled()}
          />
        </div>
      </div>
    </header>
  );
}
