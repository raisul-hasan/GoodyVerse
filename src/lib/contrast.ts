function luminance(hex: string): number {
  if (!/^#[\da-f]{6}$/i.test(hex))
    throw new Error("Expected a six-digit hex color.");
  const channels = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function readColorTokens(css: string): Readonly<Record<string, string>> {
  const colors: Record<string, string> = {};
  for (const match of css.matchAll(/(--color-[\w-]+):\s*(#[\da-f]{6})\s*;/gi)) {
    if (Object.hasOwn(colors, match[1]))
      throw new Error("Duplicate color token.");
    colors[match[1]] = match[2];
  }
  return colors;
}

export type ContrastCheck = Readonly<{
  foreground: string;
  background: string;
  minimum: number;
}>;

/** Only intentional enabled-state pairs; decorative pale borders are not controls. */
export const themeContrastChecks: readonly ContrastCheck[] = [
  ...["button-bg", "button-hover"].map((background) => ({
    foreground: "button-text",
    background,
    minimum: 4.5,
  })),
  ...["bg", "bg-section", "surface", "surface-raised", "accent-soft"].flatMap(
    (background) =>
      ["text", "text-muted", "accent"].map((foreground) => ({
        foreground,
        background,
        minimum: 4.5,
      })),
  ),
  ...["accent", "accent-hover", "danger"].map((background) => ({
    foreground: "accent-contrast",
    background,
    minimum: 4.5,
  })),
  ...["sale", "danger", "warning", "success"].flatMap((foreground) =>
    ["bg", "surface"].map((background) => ({
      foreground,
      background,
      minimum: 4.5,
    })),
  ),
  ...["bg", "surface", "surface-raised"].flatMap((background) =>
    ["text-muted", "accent", "danger"].map((foreground) => ({
      foreground,
      background,
      minimum: 3,
    })),
  ),
];

export function validateThemeContrast(css: string) {
  const colors = readColorTokens(css);
  return themeContrastChecks.map((check) => {
    const foreground = colors[`--color-${check.foreground}`];
    const background = colors[`--color-${check.background}`];
    if (!foreground || !background)
      throw new Error("A required color token is missing.");
    const ratio = contrastRatio(foreground, background);
    return { ...check, ratio, passes: ratio >= check.minimum };
  });
}
