import { z } from "zod";
import { normalizeBangladeshPhone } from "../../lib/phone";
import { versionSchema } from "../commerce/schemas";
z.config({ jitless: true });
const text = (maximum: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maximum)
    .refine((s) => !/[\u0000-\u001f\u007f]/.test(s));
export const phoneSchema = z
  .string()
  .max(40)
  .transform((value, context) => {
    try {
      return normalizeBangladeshPhone(value);
    } catch {
      context.addIssue({
        code: "custom",
        message: "Enter a valid Bangladesh mobile number.",
      });
      return z.NEVER;
    }
  });
export const checkoutContactSchema = z.strictObject({
  name: text(120),
  phone: phoneSchema,
  email: z
    .union([z.literal(""), z.email().max(254)])
    .transform((v) => v.toLowerCase()),
});
export const checkoutAddressSchema = z.strictObject({
  addressLine: text(500),
  postalCode: z.union([z.literal(""), z.string().regex(/^\d{4}$/)]),
  areaId: z.uuid(),
});
export const checkoutInputSchema = z.strictObject({
  cartVersion: versionSchema,
  contact: checkoutContactSchema,
  address: checkoutAddressSchema,
  paymentMethod: z.literal("cod"),
  acceptPolicies: z.literal(true),
});
export const checkoutPlaceSchema = checkoutInputSchema.extend({
  requestId: z.uuid(),
  quoteDigest: z.string().regex(/^[a-f0-9]{64}$/),
  quoteIssuedAt: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;
export type CheckoutPlacement = z.infer<typeof checkoutPlaceSchema>;
