import { readFileSync } from "node:fs";
import { validateThemeContrast } from "../src/lib/contrast";
import { themeNames } from "../src/config/themes";

for (const theme of themeNames) {
  const checks = validateThemeContrast(
    readFileSync(
      new URL(`../src/styles/themes/${theme}.css`, import.meta.url),
      "utf8",
    ),
  );
  for (const check of checks) {
    console.log(
      `${theme}: ${check.passes ? "PASS" : "FAIL"} ${check.foreground}/${check.background}: ${check.ratio.toFixed(2)}:1 (minimum ${check.minimum}:1)`,
    );
  }
  if (checks.some((check) => !check.passes)) process.exitCode = 1;
  console.log(
    `${theme}: ${checks.filter((check) => check.passes).length}/${checks.length} contrast pairs passed.`,
  );
}
