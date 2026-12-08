import { operatorConnection } from "./setup-catalog-production";
import { getDatabase } from "../src/server/db/client";
import { createFirstProductionAdministrator } from "../src/server/auth/auth";
import { verifyCatalogDatabase } from "./migrate-catalog-production";
let database: ReturnType<typeof getDatabase> | undefined;
try {
  const owner = await operatorConnection();
  try {
    await verifyCatalogDatabase(owner.client);
  } finally {
    await owner.client.end();
  }
  database = getDatabase();
  await database.$transaction(
    (t) =>
      createFirstProductionAdministrator(t, {
        name: process.env.BOOTSTRAP_ADMIN_NAME,
        email: process.env.BOOTSTRAP_ADMIN_EMAIL,
        password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
      }),
    { timeout: 10000 },
  );
  console.log(
    "First production administrator created. Complete authenticator enrollment at /sign-in/admin before accessing catalog tools. Remove bootstrap inputs from the operator session.",
  );
} catch {
  console.error(
    "Owner administrator bootstrap stopped. Existing accounts/passwords were not reset; inspect the private target and first-admin state.",
  );
  process.exitCode = 1;
} finally {
  await database?.$disconnect();
}
