import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isThemeName, siteTheme, themeNames } from "../../src/config/themes";
import { validateThemeContrast, readColorTokens } from "../../src/lib/contrast";

describe("central branding presets", () => {
  it("selects only a known preset and defaults to the approved charcoal", () => {
    expect(siteTheme).toBe("charcoal");
    for (const name of themeNames) expect(isThemeName(name)).toBe(true);
    for (const input of [
      null,
      {},
      "",
      "CHARCOAL",
      "charcoal; color: red",
      "system",
    ])
      expect(isThemeName(input)).toBe(false);
  });
  for (const theme of themeNames)
    it(`${theme} has complete unique accessible roles`, () => {
      const css = readFileSync(
        new URL(`../../src/styles/themes/${theme}.css`, import.meta.url),
        "utf8",
      );
      const colors = readColorTokens(css);
      expect(Object.keys(colors)).toHaveLength(18);
      const checks = validateThemeContrast(css);
      expect(checks).toHaveLength(37);
      expect(checks.every((check) => check.passes)).toBe(true);
      const broken = css.replace(
        /--color-text: #[\da-f]{6};/,
        `--color-text: ${colors["--color-bg"]};`,
      );
      expect(validateThemeContrast(broken).some((check) => !check.passes)).toBe(
        true,
      );
      expect(css).toContain(
        `color-scheme: ${theme === "charcoal" ? "dark" : "light"}`,
      );
    });
});
