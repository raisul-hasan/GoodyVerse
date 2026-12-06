import { z } from "zod";
import { versionSchema } from "../commerce/schemas";
import { checkoutAddressSchema, phoneSchema } from "../checkout/schemas";
z.config({ jitless: true });
export const addressFieldsSchema = checkoutAddressSchema.extend({
  label: z.string().trim().min(1).max(80),
  recipientName: z.string().trim().min(1).max(120),
  phone: phoneSchema,
  isDefault: z.boolean(),
});
export const saveAddressSchema = addressFieldsSchema.extend({
  id: z.uuid().optional(),
  version: versionSchema,
});
export const addressOperationSchema = z.strictObject({
  id: z.uuid(),
  version: versionSchema,
  operation: z.enum(["default", "archive"]),
});
export const addressDtoSchema = addressFieldsSchema.extend({
  id: z.uuid(),
  version: versionSchema,
  division: z.string(),
  district: z.string(),
  area: z.string(),
  available: z.boolean(),
});
export const addressesReplySchema = z.object({
  ok: z.literal(true),
  addresses: z.array(addressDtoSchema).max(20),
});
export type SavedAddress = z.infer<typeof addressDtoSchema>;
