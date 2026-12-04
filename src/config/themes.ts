/** Client branding changes are made here, never in individual pages. */
export const themeNames = ["charcoal", "paper-pine"] as const;
export type ThemeName = (typeof themeNames)[number];
export const siteTheme: ThemeName = "charcoal";

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === "string" && themeNames.some((name) => name === value);
}
