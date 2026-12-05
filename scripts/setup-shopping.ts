import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import {
  parseDatabaseUrl,
  parseShoppingConfiguration,
} from "../src/server/config/env-schema";
const path = ".env.local";
if (!existsSync(path) || lstatSync(path).isSymbolicLink())
  throw new Error("Use the owned local configuration.");
const injected = { ...process.env };
loadEnvFile(path);
Object.assign(process.env, injected);
parseDatabaseUrl(process.env.DATABASE_URL);
parseShoppingConfiguration({
  ...process.env,
  SHOPPING_ENABLED: "true",
  BETTER_AUTH_URL: "https://127.0.0.1:3000",
});
const original = readFileSync(path, "utf8");
const updated = /^SHOPPING_ENABLED=.*$/m.test(original)
  ? original.replace(/^SHOPPING_ENABLED=.*$/m, "SHOPPING_ENABLED=true")
  : original + "\nSHOPPING_ENABLED=true\n";
writeFileSync(path, updated, { mode: 0o600 });
console.log(
  "Local shopping enabled. Existing credentials and configuration values preserved.",
);
