import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  getEnvironment,
  shoppingEnabled,
  checkoutEnabled,
} from "@/server/config/env";
import { bodyFont, displayFont } from "@/config/fonts";
import { siteTheme } from "@/config/themes";
import { Header } from "@/components/shop/header";
import { Footer } from "@/components/shop/footer";
import "@/styles/globals.css";
import { headers } from "next/headers";
import {
  getPublishedNavigation,
  getPublishedStoreSettings,
  getPublishedContent,
} from "@/server/cms/public";
import Link from "next/link";
import { ShoppingProvider } from "@/components/shop/shopping-provider";
import { CartDrawer } from "@/components/shop/cart-drawer";
import { readPublishedPolicy } from "@/server/commerce/settings";
import { percentInput } from "@/server/commerce/client";
import { commerceReadiness } from "@/server/commerce/readiness";
import { AdminPublicChrome } from "@/components/admin/admin-public-chrome";

export const metadata: Metadata = {
  title: "Goody Verse — Books & stationery",
  description: "Explore the Goody Verse book and stationery catalog.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  getEnvironment();
  await headers(); // Nonces require per-request rendering, including public pages.
  const [header, mobile, footer, store, banners, policy, readiness] =
    await Promise.all([
      getPublishedNavigation("header"),
      getPublishedNavigation("mobile"),
      getPublishedNavigation("footer"),
      getPublishedStoreSettings(),
      getPublishedContent("banner"),
      shoppingEnabled() ? readPublishedPolicy() : null,
      checkoutEnabled() ? commerceReadiness() : null,
    ]);
  const vatNotice = !policy
    ? null
    : policy.data.vatMode === "exclusive"
      ? `VAT excluded · ${percentInput(policy.data.vatRateBps)}% added at checkout`
      : policy.data.vatMode === "inclusive"
        ? `VAT included (${percentInput(policy.data.vatRateBps)}%)`
        : "No VAT added under the published checkout policy";
  const fallback = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Categories", href: "/category" },
    { label: "Sale", href: "/sale" },
    { label: "Collections", href: "/collections" },
  ];
  return (
    <html
      lang="en"
      data-theme={siteTheme}
      className={`${bodyFont.variable} ${displayFont.variable}`}
    >
      <body>
        <ShoppingProvider
          enabled={shoppingEnabled()}
          checkoutEnabled={checkoutEnabled()}
          vatNotice={vatNotice}
        >
          <a href="#main-content" tabIndex={0} className="skip-link">
            Skip to main content
          </a>
          <AdminPublicChrome>
            {banners
              .filter(
                (banner) =>
                  banner.kind === "banner" &&
                  banner.placement === "announcement",
              )
              .map(
                (banner) =>
                  banner.kind === "banner" && (
                    <aside className="announcement" key={banner.id}>
                      {banner.linkUrl ? (
                        <Link href={banner.linkUrl}>
                          {banner.title}
                          {banner.title && banner.text ? " · " : ""}
                          {banner.text}
                        </Link>
                      ) : (
                        <p>
                          {banner.title}
                          {banner.title && banner.text ? " · " : ""}
                          {banner.text}
                        </p>
                      )}
                    </aside>
                  ),
              )}
            <Header
              navigation={header?.items ?? fallback}
              mobileNavigation={mobile?.items ?? header?.items ?? fallback}
              businessName={store?.businessName}
            />
          </AdminPublicChrome>
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <AdminPublicChrome>
            <Footer
              orderingOpen={checkoutEnabled() && Boolean(readiness?.ready)}
              navigation={footer?.items}
              businessName={store?.businessName}
              tagline={store?.tagline}
              address={store?.address}
              phone={store?.phone}
              email={store?.email}
              hours={store?.hours}
              socialLinks={store?.socialLinks}
            />
            <CartDrawer />
          </AdminPublicChrome>
        </ShoppingProvider>
      </body>
    </html>
  );
}
