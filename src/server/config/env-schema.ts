import { z } from "zod";

const environmentSchema = z
  .object({
    APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
    NODE_ENV: z.enum(["development", "test", "production"]).optional(),
    APP_BUILD_TARGET: z
      .enum(["default", "preview", "components", "check"])
      .default("default"),
    NEXT_PUBLIC_BASE_URL: z.url().default("http://localhost:3000"),
    PAYMENT_MODE: z.literal("sandbox").default("sandbox"),
    SMS_MODE: z.literal("sandbox").default("sandbox"),
    COURIER_MODE: z.literal("sandbox").default("sandbox"),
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
