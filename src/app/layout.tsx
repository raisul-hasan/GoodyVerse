import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getEnvironment } from "@/server/config/env";
import { bodyFont, displayFont } from "@/config/fonts";
import { Header } from "@/components/shop/header";
import { Footer } from "@/components/shop/footer";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "Goody Verse — Shop in preparation",
  description: "The Goody Verse online shop is being prepared.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  getEnvironment();
  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body>
        <a href="#main-content" tabIndex={0} className="skip-link">
          Skip to main content
        </a>
        <Header />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
