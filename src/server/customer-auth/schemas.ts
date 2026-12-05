import { z } from "zod";

export const customerEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));
export const customerPasswordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Use no more than 128 characters.");
const trap = z.string().max(200).default("");
export const registerSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: customerEmailSchema,
  password: customerPasswordSchema,
  website: trap,
});
export const customerSignInSchema = z.strictObject({
  email: customerEmailSchema,
  password: customerPasswordSchema,
  rememberMe: z.boolean().default(false),
  website: trap,
});
export const requestEmailSchema = z.strictObject({
  email: customerEmailSchema,
  website: trap,
});
export const proofTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const verifyEmailSchema = z.strictObject({ token: proofTokenSchema });
export const resetPasswordSchema = z.strictObject({
  token: proofTokenSchema,
  password: customerPasswordSchema,
});
export const emptySchema = z.strictObject({});
export const proofMetadataSchema = z.strictObject({
  purpose: z.enum(["verify", "reset"]),
  userId: z.uuid(),
  emailDigest: z.string().regex(/^[a-f0-9]{64}$/),
  securityVersion: z.number().int().nonnegative(),
});
export type ProofPurpose = z.infer<typeof proofMetadataSchema>["purpose"];
