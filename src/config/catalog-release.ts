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

export function checkedCatalogTarget(
  input: unknown = catalogTarget,
): CatalogTarget {
  const result = catalogTargetSchema.safeParse(input);
  if (!result.success)
    throw new Error(
      "Complete and verify deploy/catalog-target.json before production.",
    );
  return result.data;
}

export function validateHostedEnvironment(
  input: Readonly<Record<string, string | undefined>>,
  targetInput: unknown = catalogTarget,
) {
  const target = checkedCatalogTarget(targetInput);
  if (
    input.APP_ENV !== "production" ||
    input.LAUNCH_MODE !== "catalog" ||
    input.NEXT_PUBLIC_BASE_URL !== target.appOrigin ||
    input.BETTER_AUTH_URL !== target.appOrigin ||
    input.NETLIFY_SITE_ID !== target.siteId ||
    (input.SITE_ID !== undefined && input.SITE_ID !== target.siteId) ||
    (input.URL !== undefined && input.URL !== target.appOrigin) ||
    input.SUPABASE_PROJECT_ID !== target.supabaseProjectId ||
    input.SUPABASE_URL !==
      "https://" + target.supabaseProjectId + ".supabase.co" ||
    input.SUPABASE_STORAGE_BUCKET !== "goody-verse-media" ||
    input.SUPABASE_QUARANTINE_BUCKET !== "goody-verse-quarantine" ||
    input.NEXT_PUBLIC_UPLOAD_TRANSPORT !== "signed" ||
    ["CUSTOMER_AUTH_ENABLED", "SHOPPING_ENABLED", "CHECKOUT_ENABLED"].some(
      (name) => input[name] !== "false",
    ) ||
    input.AUTH_EMAIL_MODE !== "disabled" ||
    ["PAYMENT_MODE", "SMS_MODE", "COURIER_MODE"].some(
      (name) => input[name] !== "sandbox",
    ) ||
    input.TEST_STORAGE_MODE !== undefined ||
    !input.DATABASE_CA_CERT_BASE64 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(input.DATABASE_CA_CERT_BASE64)
  )
    throw new Error(
      "Invalid hosted catalog configuration; check the documented variable names and target.",
    );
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
