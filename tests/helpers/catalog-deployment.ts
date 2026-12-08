import target from "../../deploy/catalog-target.json" with { type: "json" };
export const catalogFixtureTarget = {
  migrationHashes: target.migrationHashes,
  siteId: "17cb640b-9798-4354-8da8-cf161775094b",
  appOrigin: "https://catalog-fixture.netlify.app",
  supabaseProjectId: "abcdefghijklmnopqrst",
  poolerHost: "aws-0-ap-southeast-1.pooler.supabase.com",
  region: "ap-southeast-1",
} as const;
export function catalogFixtureEnvironment() {
  return {
    APP_ENV: "production",
    LAUNCH_MODE: "catalog",
    NEXT_PUBLIC_BASE_URL: catalogFixtureTarget.appOrigin,
    BETTER_AUTH_URL: catalogFixtureTarget.appOrigin,
    NETLIFY_SITE_ID: catalogFixtureTarget.siteId,
    SUPABASE_PROJECT_ID: catalogFixtureTarget.supabaseProjectId,
    SUPABASE_URL: `https://${catalogFixtureTarget.supabaseProjectId}.supabase.co`,
    SUPABASE_STORAGE_BUCKET: "goody-verse-media",
    SUPABASE_QUARANTINE_BUCKET: "goody-verse-quarantine",
    NEXT_PUBLIC_UPLOAD_TRANSPORT: "signed",
    CUSTOMER_AUTH_ENABLED: "false",
    SHOPPING_ENABLED: "false",
    CHECKOUT_ENABLED: "false",
    AUTH_EMAIL_MODE: "disabled",
    PAYMENT_MODE: "sandbox",
    SMS_MODE: "sandbox",
    COURIER_MODE: "sandbox",
    DATABASE_CA_CERT_BASE64: Buffer.from(
      "fixture certificate validated independently by the Node TLS constructor",
    ).toString("base64"),
  };
}
