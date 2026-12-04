import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  readColorTokens,
  validateThemeContrast,
} from "../../src/lib/contrast";

describe("WCAG contrast calculation", () => {
  it("matches known black/white and equal-color reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 8);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 8);
    expect(contrastRatio("#526258", "#526258")).toBeCloseTo(1, 8);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.478, 3);
  });
  it("rejects unsupported or missing token values", () => {
    expect(() => contrastRatio("inherit", "#ffffff")).toThrow();
    expect(() => validateThemeContrast(":root {}")).toThrow();
    expect(() =>
      readColorTokens("--color-bg: #ffffff; --color-bg: #000000;"),
    ).toThrow("Duplicate");
  });
  it("validates the actual enabled-state theme pairs without rounded thresholds", () => {
    const css = readFileSync(
      new URL("../../src/styles/themes/paper-pine.css", import.meta.url),
      "utf8",
    );
    const checks = validateThemeContrast(css);
    expect(checks.length).toBeGreaterThan(30);
    for (const check of checks)
      expect(
        check.ratio,
        `${check.foreground}/${check.background}`,
      ).toBeGreaterThanOrEqual(check.minimum);
    const broken = css.replace(
      /--color-text: #[\da-f]{6};/,
      "--color-text: #ffffff;",
    );
    expect(validateThemeContrast(broken).some((check) => !check.passes)).toBe(
      true,
    );
  });
});
