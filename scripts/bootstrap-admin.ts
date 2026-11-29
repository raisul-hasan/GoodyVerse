import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { getDatabase } from "../src/server/db/client";
import { bootstrapAdminSchema } from "../src/server/auth/schemas";
import { createFirstDevelopmentAdministrator } from "../src/server/auth/auth";
import { parseDatabaseUrl } from "../src/server/config/env-schema";

if (existsSync(".env.local")) loadEnvFile(".env.local");
if (
  process.env.APP_ENV !== "local" ||
  process.env.TEST_STORAGE_MODE === "fake" ||
  process.env.BOOTSTRAP_CONFIRM_PROJECT_ID !== "nsbxedrbzdqikjowbusp"
) {
  throw new Error(
    "Owner bootstrap is permitted only for the approved development project.",
  );
}
const input = bootstrapAdminSchema.safeParse({
  name: process.env.BOOTSTRAP_ADMIN_NAME,
  email: process.env.BOOTSTRAP_ADMIN_EMAIL,
  password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
});
if (!input.success)
  throw new Error(
    "Privately configure valid BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD before bootstrap.",
  );
// This command never targets fixtures or the privileged migration connection.
parseDatabaseUrl(process.env.DATABASE_URL);
const database = getDatabase();
try {
  await database.$transaction((transaction) =>
    createFirstDevelopmentAdministrator(transaction, input.data),
  );
  console.log(
    "Development administrator created. Complete private authenticator enrollment before accessing admin.",
  );
} catch {
  console.error(
    "Administrator bootstrap stopped. Check whether an administrator already exists and verify private setup; no credential or provider details were printed.",
  );
  process.exitCode = 1;
} finally {
  await database.$disconnect();
}
