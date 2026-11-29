import "server-only";
import { createDatabaseClient } from "./client";

/** No fallback to development credentials when the isolated test URL is absent. */
export function getTestDatabase() {
  return createDatabaseClient(true);
}
