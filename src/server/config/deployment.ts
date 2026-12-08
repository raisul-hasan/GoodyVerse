import "server-only";
import {
  validateHostedEnvironment,
  parseHostedDatabaseUrl,
} from "../../config/catalog-release";
export function hostedDeployment() {
  return validateHostedEnvironment(process.env);
}
export function productionDatabaseUrl(
  raw: string | undefined,
  migration = false,
): URL {
  return parseHostedDatabaseUrl(raw, hostedDeployment(), migration);
}
