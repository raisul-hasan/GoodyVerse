import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getEnvironment } from "@/server/config/env";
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
    <html lang="en">
      <body>
        <a href="#main-content" tabIndex={0}>
          Skip to main content
        </a>
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
