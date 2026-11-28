import { readFileSync } from "node:fs";
import { validateThemeContrast } from "../src/lib/contrast";

const checks = validateThemeContrast(
  readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8"),
);
for (const check of checks) {
  console.log(
    `${check.passes ? "PASS" : "FAIL"} ${check.foreground}/${check.background}: ${check.ratio.toFixed(2)}:1 (minimum ${check.minimum}:1)`,
  );
}
if (checks.some((check) => !check.passes)) process.exitCode = 1;
console.log(
  `${checks.filter((check) => check.passes).length}/${checks.length} contrast pairs passed.`,
);
