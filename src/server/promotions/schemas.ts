import { z } from "zod";
import { MAX_POISHA } from "../../lib/money";
import { parseBangladeshDateTime } from "../../lib/datetime";
z.config({ jitless: true });
export const offerKindSchema = z.enum(["campaign", "coupon", "gift"]);
export type OfferKind = z.infer<typeof offerKindSchema>;
const id = z.uuid();
const amount = z.number().int().min(0).max(MAX_POISHA);
const percent = z.number().int().min(1).max(10000);
const version = z.number().int().min(0).max(2_147_483_646);
const ids = z
  .array(id)
  .max(1000)
  .refine(
    (rows) => new Set(rows).size === rows.length,
    "Choose each item only once.",
  );
const instant = z.iso.datetime({ offset: false });
export const bangladeshInputSchema = z
  .string()
  .max(16)
  .transform((value, context) => {
    try {
      return parseBangladeshDateTime(value).toISOString();
    } catch (error) {
      context.addIssue({
        code: "custom",
        message:
          error instanceof Error
            ? error.message
            : "Enter a valid Bangladesh date and time.",
      });
      return z.NEVER;
    }
  });
export const promoCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(
    z
      .string()
      .regex(
        /^[A-Z0-9][A-Z0-9_-]{2,31}$/,
        "Use 3-32 letters, digits, underscores or hyphens.",
      ),
  );
const shared = {
  name: z.string().trim().max(160),
  copy: z.string().trim().max(1000),
  enabled: z.boolean(),
  startsAt: instant.nullable(),
  endsAt: instant.nullable(),
};
export const campaignDraftSchema = z.strictObject({
  ...shared,
  percentBps: percent.nullable(),
  coverage: z.enum(["all", "products", "categories"]).nullable(),
  productIds: ids,
  categoryIds: ids,
  sortOrder: z.number().int().min(0).max(1_000_000),
});
export const couponDraftSchema = z.strictObject({
  ...shared,
  code: z.union([z.literal(""), promoCodeSchema]),
  discountKind: z.enum(["percentage", "fixed"]).nullable(),
  percentBps: percent.nullable(),
  amountPoisha: amount.nullable(),
  minimumSubtotalPoisha: amount.nullable(),
  totalLimit: z.number().int().min(1).max(2_147_483_647).nullable(),
  customerLimit: z.number().int().min(1).max(2_147_483_647).nullable(),
  categoryIds: ids,
});
export const giftDraftSchema = z.strictObject({
  ...shared,
  variantId: id.nullable(),
  trigger: z.enum(["every-order", "minimum"]).nullable(),
  minimumNetSubtotalPoisha: amount.nullable(),
});
type Scheduled = z.infer<z.ZodObject<typeof shared>>;
function schedule(value: Scheduled, context: z.RefinementCtx) {
  if (!value.name)
    context.addIssue({
      code: "custom",
      path: ["name"],
      message: "Enter an offer name.",
    });
  if (
    !value.startsAt ||
    !value.endsAt ||
    Date.parse(value.startsAt) >= Date.parse(value.endsAt)
  )
    context.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "Choose a start and a later end time.",
    });
}
export const campaignPublishSchema = campaignDraftSchema.superRefine(
  (value, context) => {
    schedule(value, context);
    if (value.percentBps === null)
      context.addIssue({
        code: "custom",
        path: ["percentBps"],
        message: "Enter the percentage.",
      });
    if (
      !value.coverage ||
      (value.coverage === "products" && !value.productIds.length) ||
      (value.coverage === "categories" && !value.categoryIds.length) ||
      (value.coverage !== "products" && value.productIds.length > 0) ||
      (value.coverage !== "categories" && value.categoryIds.length > 0)
    )
      context.addIssue({
        code: "custom",
        path: ["coverage"],
        message: "Choose coverage and matching product or category selections.",
      });
  },
);
export const couponPublishSchema = couponDraftSchema.superRefine(
  (value, context) => {
    schedule(value, context);
    if (
      !value.code ||
      !value.discountKind ||
      value.minimumSubtotalPoisha === null
    )
      context.addIssue({
        code: "custom",
        path: ["code"],
        message: "Enter a code, discount type and minimum subtotal.",
      });
    if (
      (value.discountKind === "percentage" &&
        (value.percentBps === null || value.amountPoisha !== null)) ||
      (value.discountKind === "fixed" &&
        (value.amountPoisha === null ||
          value.amountPoisha < 1 ||
          value.percentBps !== null))
    )
      context.addIssue({
        code: "custom",
        path: ["discountKind"],
        message: "Enter only the value for the selected discount type.",
      });
  },
);
export const giftPublishSchema = giftDraftSchema.superRefine(
  (value, context) => {
    schedule(value, context);
    if (
      !value.copy ||
      !value.variantId ||
      !value.trigger ||
      (value.trigger === "minimum" &&
        value.minimumNetSubtotalPoisha === null) ||
      (value.trigger === "every-order" &&
        value.minimumNetSubtotalPoisha !== null)
    )
      context.addIssue({
        code: "custom",
        path: ["variantId"],
        message: "Choose a gift, qualification rule and customer message.",
      });
  },
);
export type CampaignDraft = z.infer<typeof campaignDraftSchema>;
export type CouponDraft = z.infer<typeof couponDraftSchema>;
export type GiftDraft = z.infer<typeof giftDraftSchema>;
export type OfferDraft = CampaignDraft | CouponDraft | GiftDraft;
export const saveOfferSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("campaign"),
    id: id.optional(),
    version,
    draft: campaignDraftSchema,
  }),
  z.strictObject({
    kind: z.literal("coupon"),
    id: id.optional(),
    version,
    draft: couponDraftSchema,
  }),
  z.strictObject({
    kind: z.literal("gift"),
    id: id.optional(),
    version,
    draft: giftDraftSchema,
  }),
]);
export const offerIdentitySchema = z.strictObject({
  kind: offerKindSchema,
  id,
});
export const offerPublicationSchema = offerIdentitySchema.extend({
  version,
  operation: z.enum(["publish", "archive"]),
});
export function emptyCampaignDraft(): CampaignDraft {
  return {
    name: "",
    copy: "",
    enabled: false,
    startsAt: null,
    endsAt: null,
    percentBps: null,
    coverage: null,
    productIds: [],
    categoryIds: [],
    sortOrder: 0,
  };
}
export function emptyCouponDraft(): CouponDraft {
  return {
    name: "",
    copy: "",
    enabled: false,
    startsAt: null,
    endsAt: null,
    code: "",
    discountKind: null,
    percentBps: null,
    amountPoisha: null,
    minimumSubtotalPoisha: null,
    totalLimit: null,
    customerLimit: null,
    categoryIds: [],
  };
}
export function emptyGiftDraft(): GiftDraft {
  return {
    name: "",
    copy: "",
    enabled: false,
    startsAt: null,
    endsAt: null,
    variantId: null,
    trigger: null,
    minimumNetSubtotalPoisha: null,
  };
}
