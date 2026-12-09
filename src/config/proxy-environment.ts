import type {} from "@netlify/edge-functions";
import { HostedCatalogConfigurationError } from "./catalog-release";

const names = [
  "APP_ENV",
  "APP_BUILD_TARGET",
  "LAUNCH_MODE",
  "NEXT_PUBLIC_BASE_URL",
  "BETTER_AUTH_URL",
  "NETLIFY_SITE_ID",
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
    if (hosted) {
      // Edge site identity comes from trusted invocation context, not env aliases.
      const site = Netlify.context?.site;
      if (!site?.id)
        throw new HostedCatalogConfigurationError("GV-CFG-06-MISSING");
      if (!site.url)
        throw new HostedCatalogConfigurationError("GV-CFG-07-MISSING");
      snapshot.SITE_ID = site.id;
      // Netlify may report its main site metadata with HTTP despite HTTPS serving.
      // Interpret only the plain provider root form; the strict validator still
      // binds the resulting HTTPS origin and site UUID to the reviewed target.
      snapshot.URL =
        /^http:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.netlify\.app\/?$/.test(
          site.url,
        )
          ? "https:" + site.url.slice("http:".length)
          : site.url;
    } else {
      // These reserved variables are the documented metadata API in Node functions.
      snapshot.SITE_ID = process.env.SITE_ID;
      snapshot.URL = process.env.URL;
    }
    return { hosted, values: Object.freeze(snapshot) };
  } catch (error) {
    if (error instanceof HostedCatalogConfigurationError) throw error;
    // Provider errors may contain private payloads; never attach the original exception.
    throw new HostedCatalogConfigurationError("GV-CFG-22-UNAVAILABLE");
  }
}
