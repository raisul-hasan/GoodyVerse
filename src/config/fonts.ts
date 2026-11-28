import { DM_Sans, Fraunces } from "next/font/google";

export const bodyFont = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
  fallback: ["Arial", "sans-serif"],
});

export const displayFont = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  fallback: ["Georgia", "serif"],
});
