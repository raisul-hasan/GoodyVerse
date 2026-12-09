import type {} from "@netlify/edge-functions";
import { HostedCatalogConfigurationError } from "./catalog-release";

const names = [
  "APP_ENV",
  "APP_BUILD_TARGET",
  "LAUNCH_MODE",
  "NEXT_PUBLIC_BASE_URL",
  "BETTER_AUTH_URL",
  "NETLIFY_SITE_ID",
  "SITE_ID",
  "URL",
  "SUPABASE_PROJECT_ID",
  "SUPABASE_URL",
  "SUPABASE_STORAGE_BUCKET",
  "SUPABASE_QUARANTINE_BUCKET",
  "NEXT_PUBLIC_UPLOAD_TRANSPORT",
  "CUSTOMER_AUTH_ENABLED",
  "SHOPPING_ENABLED",
  "CHECKOUT_ENABLED",
  "AUTH_EMAIL_MODE",
  "PAYMENT_MODE",
  "SMS_MODE",
  "COURIER_MODE",
  "TEST_STORAGE_MODE",
  "DATABASE_CA_CERT_BASE64",
  "HOST_REQUEST_GUARD_KEY",
] as const;

/** Read application keys from the host API on Edge, without changing global process state. */
export function readProxyEnvironment(): {
  hosted: boolean;
  values: Readonly<Record<string, string | undefined>>;
} {
  try {
    const hosted = typeof Netlify !== "undefined";
    const snapshot: Record<string, string | undefined> = {};
    for (const name of names)
      snapshot[name] = hosted ? Netlify.env.get(name) : process.env[name];
    // NODE_ENV is supplied/inlined by Next, not an owner-defined application key.
    snapshot.NODE_ENV = process.env.NODE_ENV;
    // Preserve any read-only provider identity present in Node's runtime namespace.
    for (const [name, reference] of [
      ["SITE_ID", "GV-CFG-06-MISMATCH"],
      ["URL", "GV-CFG-07-MISMATCH"],
    ] as const) {
      const nodeValue = process.env[name];
      if (
        nodeValue !== undefined &&
        snapshot[name] !== undefined &&
        nodeValue !== snapshot[name]
      )
        throw new HostedCatalogConfigurationError(reference);
      snapshot[name] = nodeValue ?? snapshot[name];
    }
    return { hosted, values: Object.freeze(snapshot) };
  } catch (error) {
    if (error instanceof HostedCatalogConfigurationError) throw error;
    // Provider errors may contain private payloads; never attach the original exception.
    throw new HostedCatalogConfigurationError("GV-CFG-22-UNAVAILABLE");
  }
}
