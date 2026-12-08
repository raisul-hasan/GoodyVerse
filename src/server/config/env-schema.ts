import { z } from "zod";
import {
  validateHostedEnvironment,
  catalogTarget,
} from "../../config/catalog-release";

const environmentSchema = z
  .object({
    APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
    NODE_ENV: z.enum(["development", "test", "production"]).optional(),
    APP_BUILD_TARGET: z
      .enum([
        "default",
        "preview",
        "components",
        "check",
        "catalog-check",
        "catalog",
      ])
      .default("default"),
    LAUNCH_MODE: z.enum(["development", "catalog"]).default("development"),
    NEXT_PUBLIC_UPLOAD_TRANSPORT: z
      .enum(["multipart", "signed"])
      .default("multipart"),
    NEXT_PUBLIC_BASE_URL: z.url().default("http://localhost:3000"),
    PAYMENT_MODE: z.literal("sandbox").default("sandbox"),
    SMS_MODE: z.literal("sandbox").default("sandbox"),
    COURIER_MODE: z.literal("sandbox").default("sandbox"),
    CUSTOMER_AUTH_ENABLED: z.enum(["true", "false"]).default("false"),
    SHOPPING_ENABLED: z.enum(["true", "false"]).default("false"),
    CHECKOUT_ENABLED: z.enum(["true", "false"]).default("false"),
    AUTH_EMAIL_MODE: z.enum(["disabled", "preview"]).default("disabled"),
  })
  .superRefine((environment, context) => {
    if (!URL.canParse(environment.NEXT_PUBLIC_BASE_URL)) return;
    const url = new URL(environment.NEXT_PUBLIC_BASE_URL);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username !== "" ||
      url.password !== "" ||
      (environment.APP_ENV !== "local" && url.protocol !== "https:")
    ) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_BASE_URL"],
        message: "Invalid application URL",
      });
    }
  });

export type ApplicationEnvironment = z.infer<typeof environmentSchema>;

const keySchema = z.string().refine((value) => {
  try {
    return (
      /^[A-Za-z0-9+/]{43}=$/.test(value) &&
      atob(value).length === 32 &&
      btoa(atob(value)) === value
    );
  } catch {
    return false;
  }
});
const authConfigurationSchema = z.object({
  BETTER_AUTH_URL: z.url().refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ["127.0.0.1", "localhost"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/"
    );
  }),
  BETTER_AUTH_SECRET: keySchema,
  ADMIN_2FA_ENCRYPTION_KEY: keySchema,
  RECOVERY_CODE_PEPPER: keySchema,
  RATE_LIMIT_PEPPER: keySchema,
});
export type AuthConfiguration = z.infer<typeof authConfigurationSchema>;

const shoppingConfigurationSchema = authConfigurationSchema
  .pick({ BETTER_AUTH_URL: true, RATE_LIMIT_PEPPER: true })
  .extend({ APP_ENV: z.literal("local"), SHOPPING_ENABLED: z.literal("true") });
export type ShoppingConfiguration = z.infer<typeof shoppingConfigurationSchema>;
export function parseShoppingConfiguration(
  input: Readonly<Record<string, string | undefined>>,
): ShoppingConfiguration {
  const result = shoppingConfigurationSchema.safeParse(input);
  if (
    !result.success ||
    !["3000", "3100"].includes(new URL(result.data.BETTER_AUTH_URL).port)
  )
    throw new Error("Shopping is temporarily unavailable.");
  return result.data;
}

const customerConfigurationSchema = authConfigurationSchema
  .pick({ BETTER_AUTH_URL: true, RATE_LIMIT_PEPPER: true })
  .extend({
    APP_ENV: z.literal("local"),
    CUSTOMER_AUTH_ENABLED: z.literal("true"),
    AUTH_EMAIL_MODE: z.literal("preview"),
    CUSTOMER_AUTH_SECRET: keySchema,
    AUTH_EMAIL_PREVIEW_KEY: keySchema,
  });
export type CustomerConfiguration = z.infer<typeof customerConfigurationSchema>;
export function parseCustomerConfiguration(
  input: Readonly<Record<string, string | undefined>>,
): CustomerConfiguration {
  const result = customerConfigurationSchema.safeParse(input);
  if (
    !result.success ||
    input.CUSTOMER_AUTH_SECRET === input.AUTH_EMAIL_PREVIEW_KEY ||
    [input.BETTER_AUTH_SECRET, input.ADMIN_2FA_ENCRYPTION_KEY].some(
      (key) => key !== undefined && key === input.CUSTOMER_AUTH_SECRET,
    )
  )
    throw new Error("Customer accounts are temporarily unavailable.");
  return result.data;
}

export function parseAuthConfiguration(
  input: Readonly<Record<string, string | undefined>>,
  targetInput: unknown = catalogTarget,
): AuthConfiguration {
  if (input.APP_ENV === "production")
    validateHostedEnvironment(input, targetInput);
  const schema =
    input.APP_ENV === "production"
      ? authConfigurationSchema.extend({ BETTER_AUTH_URL: z.url() })
      : authConfigurationSchema;
  const result = schema.safeParse(input);
  if (!result.success) {
    const names = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ].sort();
    throw new Error(
      `Invalid authentication configuration: ${names.join(", ")}`,
    );
  }
  return result.data;
}

/** Application connections must never use the privileged migration identity. */
export function parseDatabaseUrl(raw: string | undefined, test = false): URL {
  const parsed = z.url().safeParse(raw);
  if (!parsed.success)
    throw new Error("Invalid database runtime configuration.");
  const url = new URL(parsed.data);
  const user = decodeURIComponent(url.username);
  const project = "nsbxedrbzdqikjowbusp";
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  const approved = test
    ? local &&
      ((url.pathname === "/goody_verse_test" && url.port === "55432") ||
        (url.pathname === "/goody_verse_catalog_test" &&
          url.port === "55433")) &&
      user === "goody_verse_runtime"
    : url.hostname === "aws-0-ap-southeast-1.pooler.supabase.com" &&
      url.port === "5432" &&
      url.pathname === "/postgres" &&
      user === `goody_verse_runtime.${project}`;
  if (
    !approved ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.password ||
    url.hash ||
    url.search
  ) {
    throw new Error("Refusing an unapproved database runtime target.");
  }
  return url;
}

export function parseEnvironment(
  input: Readonly<Record<string, string | undefined>>,
): ApplicationEnvironment {
  const result = environmentSchema.safeParse(input);
  if (!result.success) {
    const names = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0]))),
    ].sort();
    throw new Error(`Invalid application configuration: ${names.join(", ")}`);
  }
  return result.data;
}
