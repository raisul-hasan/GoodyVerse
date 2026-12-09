import { z } from "zod";
import configuredTarget from "../../deploy/catalog-target.json" with { type: "json" };

export const catalogTargetSchema = z.strictObject({
  migrationHashes: z
    .record(
      z.string().regex(/^\d{14}_[a-z_]+$/),
      z.string().regex(/^[a-f0-9]{64}$/),
    )
    .refine((value) => Object.keys(value).length === 7),
  siteId: z.uuid(),
  appOrigin: z.url().refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.netlify\.app$/.test(
        url.hostname,
      ) &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/" &&
      value === url.origin
    );
  }),
  supabaseProjectId: z.string().regex(/^[a-z]{20}$/),
  poolerHost: z
    .string()
    .regex(/^aws-\d+-ap-southeast-1\.pooler\.supabase\.com$/),
  region: z.literal("ap-southeast-1"),
});
export type CatalogTarget = z.infer<typeof catalogTargetSchema>;
export const catalogTarget = configuredTarget;

// References contain only fixed identifiers. Never attach configuration values to errors.
export const hostedConfigurationReferences = {
  TARGET: "GV-CFG-00",
  APP_ENV: "GV-CFG-01",
  LAUNCH_MODE: "GV-CFG-02",
  NEXT_PUBLIC_BASE_URL: "GV-CFG-03",
  BETTER_AUTH_URL: "GV-CFG-04",
  NETLIFY_SITE_ID: "GV-CFG-05",
  SITE_ID: "GV-CFG-06",
  URL: "GV-CFG-07",
  SUPABASE_PROJECT_ID: "GV-CFG-08",
  SUPABASE_URL: "GV-CFG-09",
  SUPABASE_STORAGE_BUCKET: "GV-CFG-10",
  SUPABASE_QUARANTINE_BUCKET: "GV-CFG-11",
  NEXT_PUBLIC_UPLOAD_TRANSPORT: "GV-CFG-12",
  CUSTOMER_AUTH_ENABLED: "GV-CFG-13",
  SHOPPING_ENABLED: "GV-CFG-14",
  CHECKOUT_ENABLED: "GV-CFG-15",
  AUTH_EMAIL_MODE: "GV-CFG-16",
  PAYMENT_MODE: "GV-CFG-17",
  SMS_MODE: "GV-CFG-18",
  COURIER_MODE: "GV-CFG-19",
  TEST_STORAGE_MODE: "GV-CFG-20",
  DATABASE_CA_CERT_BASE64: "GV-CFG-21",
  RUNTIME_ENVIRONMENT: "GV-CFG-22",
} as const;
type ConfigurationReference =
  `${(typeof hostedConfigurationReferences)[keyof typeof hostedConfigurationReferences]}-${"MISSING" | "MISMATCH" | "FORBIDDEN" | "INVALID" | "UNAVAILABLE"}`;

const providerUrlDetails = {
  type: "GV-URL-TYPE",
  malformed: "GV-URL-MALFORMED",
  whitespace: "GV-URL-WHITESPACE",
  credentials: "GV-URL-CREDENTIALS",
  hostname: "GV-URL-HOST",
  http: "GV-URL-HTTP",
  scheme: "GV-URL-SCHEME",
  port: "GV-URL-PORT",
  path: "GV-URL-PATH",
  query: "GV-URL-QUERY",
  fragment: "GV-URL-FRAGMENT",
  serialization: "GV-URL-SERIALIZATION",
} as const;
type ProviderUrlDetail =
  (typeof providerUrlDetails)[keyof typeof providerUrlDetails];

/** Classify rejected metadata only; no supplied URL component can leave this function. */
function providerUrlMismatchDetail(
  value: unknown,
  approvedOrigin: string,
): ProviderUrlDetail {
  if (typeof value !== "string") return providerUrlDetails.type;
  if (/\s/.test(value)) return providerUrlDetails.whitespace;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return providerUrlDetails.malformed;
  }
  if (url.username || url.password) return providerUrlDetails.credentials;
  if (url.hostname !== new URL(approvedOrigin).hostname)
    return providerUrlDetails.hostname;
  if (url.protocol === "http:") return providerUrlDetails.http;
  if (url.protocol !== "https:") return providerUrlDetails.scheme;
  // URL.port drops explicit default ports; classify the raw authority as well.
  if (url.port || /^https:\/\/[^/?#]*:\d+(?=[/?#]|$)/i.test(value))
    return providerUrlDetails.port;
  if (url.pathname !== "/") return providerUrlDetails.path;
  if (value.includes("?")) return providerUrlDetails.query;
  if (value.includes("#")) return providerUrlDetails.fragment;
  return providerUrlDetails.serialization;
}

export class HostedCatalogConfigurationError extends Error {
  constructor(
    readonly reference: ConfigurationReference,
    message = "Invalid hosted catalog configuration; check the documented variable names and target.",
    readonly detail?: ProviderUrlDetail,
  ) {
    super(message);
    this.name = "HostedCatalogConfigurationError";
  }
}

export function checkedCatalogTarget(
  input: unknown = catalogTarget,
): CatalogTarget {
  const result = catalogTargetSchema.safeParse(input);
  if (!result.success)
    throw new HostedCatalogConfigurationError(
      "GV-CFG-00-INVALID",
      "Complete and verify deploy/catalog-target.json before production.",
    );
  return result.data;
}

export function validateHostedEnvironment(
  input: Readonly<Record<string, string | undefined>>,
  targetInput: unknown = catalogTarget,
) {
  const target = checkedCatalogTarget(targetInput);
  const expected = {
    APP_ENV: "production",
    LAUNCH_MODE: "catalog",
    NEXT_PUBLIC_BASE_URL: target.appOrigin,
    BETTER_AUTH_URL: target.appOrigin,
    NETLIFY_SITE_ID: target.siteId,
    SITE_ID: target.siteId,
    URL: target.appOrigin,
    SUPABASE_PROJECT_ID: target.supabaseProjectId,
    SUPABASE_URL: "https://" + target.supabaseProjectId + ".supabase.co",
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
  } as const;
  for (const name of Object.keys(expected) as (keyof typeof expected)[]) {
    const value = input[name];
    if ((name === "SITE_ID" || name === "URL") && value === undefined) continue;
    // Provider URL is identity metadata, not an application request destination.
    // Netlify reports HTTP in both Edge context and Node; bind the exact host/root.
    if (
      name === "URL" &&
      (value === target.appOrigin + "/" ||
        value === target.appOrigin.replace(/^https:/, "http:") ||
        value === target.appOrigin.replace(/^https:/, "http:") + "/")
    )
      continue;
    if (value !== expected[name])
      throw new HostedCatalogConfigurationError(
        `${hostedConfigurationReferences[name]}-${value === undefined || value === "" ? "MISSING" : "MISMATCH"}`,
        undefined,
        name === "URL" && value !== undefined && value !== ""
          ? providerUrlMismatchDetail(value, target.appOrigin)
          : undefined,
      );
  }
  if (input.TEST_STORAGE_MODE !== undefined)
    throw new HostedCatalogConfigurationError("GV-CFG-20-FORBIDDEN");
  if (!input.DATABASE_CA_CERT_BASE64)
    throw new HostedCatalogConfigurationError("GV-CFG-21-MISSING");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(input.DATABASE_CA_CERT_BASE64))
    throw new HostedCatalogConfigurationError("GV-CFG-21-INVALID");
  return target;
}

export function catalogFeatureDisabled(path: string): boolean {
  try {
    path = decodeURIComponent(path);
  } catch {
    return true;
  }
  if (path === "/sign-in/admin" || path.startsWith("/sign-in/admin/"))
    return false;
  return (
    /^\/(?:sign-in|account|cart|favorites|checkout|track-order|order-confirmation)(?:\/|$)/.test(
      path,
    ) ||
    /^\/api\/(?:customer-auth|shopping|checkout|orders|addresses)(?:\/|$)/.test(
      path,
    ) ||
    /^\/admin\/(?:orders|commerce|delivery|dev)(?:\/|$)/.test(path)
  );
}

export function parseHostedDatabaseUrl(
  raw: string | undefined,
  target: CatalogTarget,
  migration = false,
): URL {
  let url: URL;
  try {
    url = new URL(raw ?? "");
  } catch {
    throw new Error("Invalid production database configuration.");
  }
  const allowedOptions = new Set(migration ? [] : ["pgbouncer"]);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.hostname !== target.poolerHost ||
    url.port !== (migration ? "5432" : "6543") ||
    url.pathname !== "/postgres" ||
    url.hash ||
    !url.password ||
    decodeURIComponent(url.username) !==
      (migration ? "postgres." : "goody_verse_runtime.") +
        target.supabaseProjectId ||
    [...url.searchParams].some(
      ([name, value]) => !allowedOptions.has(name) || value !== "true",
    ) ||
    [...url.searchParams.keys()].length !==
      new Set(url.searchParams.keys()).size
  )
    throw new Error(
      "Refusing an unapproved production database identity or target.",
    );
  url.search = "";
  return url;
}
