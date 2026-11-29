import { z } from "zod";
import { passwordSchema } from "./password";

export const adminSignInSchema = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: passwordSchema,
  })
  .strict();
export const bootstrapAdminSchema = adminSignInSchema.extend({
  name: z.string().trim().min(1).max(100),
});
export const totpInputSchema = z
  .object({
    code: z
      .string()
      .regex(/^\d{6}$/, "Enter the six-digit authenticator code."),
  })
  .strict();
export const recoveryInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(
        /^(?:[a-fA-F0-9]{8}-){4}[a-fA-F0-9]{8}$|^[a-fA-F0-9]{40}$/,
        "Enter a complete recovery code.",
      ),
  })
  .strict();
