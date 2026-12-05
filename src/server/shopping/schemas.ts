import { z } from "zod";
import { MAX_POISHA } from "../../lib/money";
// This shared module is evaluated before its client importer. Configure before
// constructing schemas so Zod never probes eval under the browser's strict CSP.
z.config({ jitless: true });
const id = z.uuid();
const version = z.number().int().min(0).max(2_147_483_646);
const quantity = z.number().int().min(1).max(10);
const receipt = { requestId: id, expectedVersion: version };
export const addSchema = z.strictObject({
  ...receipt,
  variantId: id,
  quantity: quantity.default(1),
});
export const updateSchema = z
  .strictObject({
    ...receipt,
    items: z.array(z.strictObject({ variantId: id, quantity })).max(100),
  })
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.variantId)).size ===
      value.items.length,
  );
export const removeSchema = z.strictObject({ ...receipt, variantId: id });
export const bulkSchema = z.strictObject(receipt);
export const favoriteSchema = z.strictObject({
  expectedVersion: version,
  productId: id,
  variantId: id.nullable().default(null),
});
export const removeFavoriteSchema = z.strictObject({
  expectedVersion: version,
  productId: id,
});
export const shareSchema = z.strictObject({ expectedVersion: version });
export const sharedReadSchema = z.strictObject({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
export const emptySchema = z.strictObject({});
const amount = z.number().int().min(0).max(MAX_POISHA);
export const shoppingOptionSchema = z.strictObject({
  id,
  label: z.string(),
  sku: z.string(),
  stock: z.number().int().nonnegative(),
  availability: z.enum(["in_stock", "out_of_stock", "pre_order"]),
  effectivePricePoisha: amount,
  originalPricePoisha: amount.nullable(),
  discountPercent: z.number().int().min(0).max(100),
});
export const shoppingProductSchema = z.strictObject({
  id,
  title: z.string(),
  slug: z.string(),
  type: z.enum(["book", "stationery"]),
  variants: z.array(shoppingOptionSchema).max(100),
  image: z
    .strictObject({
      id,
      alt: z.string(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .nullable(),
});
export type ShoppingProduct = z.infer<typeof shoppingProductSchema>;
export type ShoppingOption = z.infer<typeof shoppingOptionSchema>;
export const cartLineSchema = z.strictObject({
  variantId: id,
  quantity,
  product: shoppingProductSchema.nullable(),
  variant: shoppingOptionSchema.nullable(),
  unitPricePoisha: amount.nullable(),
  lineTotalPoisha: amount.nullable(),
  issue: z.enum(["unavailable", "pre-order", "stock", "quantity"]).nullable(),
  priceChanged: z.boolean(),
  maxQuantity: z.number().int().min(0).max(10),
});
export const favoriteLineSchema = z.strictObject({
  productId: id,
  variantId: id.nullable(),
  product: shoppingProductSchema.nullable(),
});
export const shoppingStateSchema = z.strictObject({
  cartVersion: version,
  wishlistVersion: version,
  units: z.number().int().min(0).max(1000),
  subtotalPoisha: amount,
  cart: z.array(cartLineSchema).max(100),
  favorites: z.array(favoriteLineSchema).max(200),
  shareActive: z.boolean(),
  shareExpiresAt: z.iso.datetime().nullable(),
  pendingMerge: z.boolean(),
  notice: z.string().max(250).nullable(),
});
export type ShoppingState = z.infer<typeof shoppingStateSchema>;
export const operationResultSchema = z.strictObject({
  added: z.number().int().min(0).max(200),
  skipped: z.number().int().min(0).max(200),
  needsOption: z.number().int().min(0).max(200),
});
export const shoppingReplySchema = z.strictObject({
  ok: z.boolean(),
  error: z.string().max(250).optional(),
  state: shoppingStateSchema.optional(),
  result: operationResultSchema.optional(),
  shareLink: z.string().max(500).optional(),
  shared: z.array(shoppingProductSchema).max(200).optional(),
});
