import { z } from "zod";
import { versionSchema, poishaSchema } from "../commerce/schemas";
import {
  phoneSchema,
  checkoutContactSchema,
  checkoutAddressSchema,
} from "../checkout/schemas";
z.config({ jitless: true });
export const orderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
]);
export const orderIdentitySchema = z.strictObject({ id: z.uuid() });
export const orderDetailSchema = z.strictObject({
  id: z.uuid(),
  number: z.string().regex(/^GV-[0-9]{1,20}$/),
  status: orderStatusSchema,
  paymentStatus: z.enum(["unpaid", "cash_collected"]),
  version: versionSchema,
  createdAt: z.iso.datetime(),
  contact: checkoutContactSchema,
  address: checkoutAddressSchema.extend({
    division: z.string(),
    district: z.string(),
    area: z.string(),
  }),
  subtotalPoisha: poishaSchema,
  deliveryPoisha: poishaSchema,
  vatPoisha: poishaSchema,
  addedVatPoisha: poishaSchema,
  totalPoisha: poishaSchema,
  requiresPhoneConfirmation: z.boolean(),
  phoneConfirmed: z.boolean(),
  carrier: z.string().nullable(),
  trackingReference: z.string().nullable(),
  delivery: z.strictObject({
    name: z.string(),
    minDays: z.number().int(),
    maxDays: z.number().int(),
  }),
  items: z
    .array(
      z.strictObject({
        id: z.uuid(),
        title: z.string(),
        sku: z.string(),
        edition: z.string().nullable(),
        format: z.string().nullable(),
        color: z.string().nullable(),
        size: z.string().nullable(),
        quantity: z.number().int().min(1).max(10),
        unitPricePoisha: poishaSchema,
        totalPoisha: poishaSchema,
        vatPoisha: poishaSchema,
      }),
    )
    .min(1)
    .max(100),
  events: z.array(
    z.strictObject({
      id: z.uuid(),
      kind: z.enum([
        "created",
        "confirmed",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
        "claimed",
        "cash_collected",
      ]),
      createdAt: z.iso.datetime(),
    }),
  ),
  payment: z
    .strictObject({
      status: z.enum(["unpaid", "cash_collected"]),
      method: z.literal("cod"),
      amountPoisha: poishaSchema,
    })
    .nullable(),
});
export const orderReplySchema = z.object({
  ok: z.literal(true),
  order: orderDetailSchema,
});
export const orderLookupSchema = z.strictObject({
  number: z
    .string()
    .trim()
    .regex(/^GV-[0-9]{1,20}$/),
  phone: phoneSchema,
});
export const orderListSchema = z.strictObject({
  page: z.number().int().min(1).max(100000).default(1),
  status: orderStatusSchema.optional(),
});
export const orderTransitionSchema = z.strictObject({
  id: z.uuid(),
  version: versionSchema,
  requestId: z.uuid(),
  status: orderStatusSchema,
  phoneConfirmed: z.boolean().default(false),
  carrier: z.string().trim().min(1).max(80).optional(),
  trackingReference: z.string().trim().min(1).max(120).optional(),
});
export function canTransitionOrder(
  current: string,
  next: string,
  kind: "admin" | "customer" | "guest",
) {
  if (kind !== "admin")
    return next === "cancelled" && ["pending", "confirmed"].includes(current);
  return (
    (current === "pending" && ["confirmed", "cancelled"].includes(next)) ||
    (current === "confirmed" && ["packed", "cancelled"].includes(next)) ||
    (current === "packed" && ["shipped", "cancelled"].includes(next)) ||
    (current === "shipped" && next === "delivered")
  );
}
