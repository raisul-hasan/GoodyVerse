import "server-only";
import { z } from "zod";
import { MAX_POISHA } from "../../lib/money";

const catalogPriceSchema = z
  .strictObject({
    pricePoisha: z.number().int().nonnegative().max(MAX_POISHA),
    compareAtPricePoisha: z
      .number()
      .int()
      .nonnegative()
      .max(MAX_POISHA)
      .nullable(),
  })
  .refine(
    (value) =>
      value.compareAtPricePoisha === null ||
      value.compareAtPricePoisha > value.pricePoisha,
  );

type CatalogInput = {
  kind: "catalog";
  pricePoisha: number;
  compareAtPricePoisha: number | null;
};
type CatalogPrice = {
  effectivePricePoisha: number;
  originalPricePoisha: number | null;
  discountPercent: number;
};
const campaignRuleSchema = z.strictObject({
  revisionId: z.uuid(),
  percentBps: z.number().int().min(1).max(10000),
});
const offerLineSchema = z.strictObject({
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(10),
  unitPricePoisha: z.number().int().min(0).max(MAX_POISHA),
  categoryIds: z.array(z.uuid()).default([]),
  campaigns: z.array(campaignRuleSchema).default([]),
});
const couponRuleSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("percentage"),
    revisionId: z.uuid(),
    percentBps: z.number().int().min(1).max(10000),
    minimumSubtotalPoisha: z.number().int().min(0).max(MAX_POISHA),
    categoryIds: z.array(z.uuid()),
  }),
  z.strictObject({
    kind: z.literal("fixed"),
    revisionId: z.uuid(),
    amountPoisha: z.number().int().min(1).max(MAX_POISHA),
    minimumSubtotalPoisha: z.number().int().min(0).max(MAX_POISHA),
    categoryIds: z.array(z.uuid()),
  }),
]);
const offersSchema = z.strictObject({
  kind: z.literal("offers"),
  lines: z.array(offerLineSchema).max(100),
  coupon: couponRuleSchema.nullable().default(null),
  gift: z
    .strictObject({
      revisionId: z.uuid(),
      variantId: z.uuid(),
      stock: z.number().int().nonnegative(),
      minimumNetSubtotalPoisha: z
        .number()
        .int()
        .min(0)
        .max(MAX_POISHA)
        .nullable(),
    })
    .nullable()
    .default(null),
});
export type OfferPriceInput = z.input<typeof offersSchema>;
export type OfferPrice = {
  baseSubtotalPoisha: number;
  campaignSubtotalPoisha: number;
  discountPoisha: number;
  campaignDiscountPoisha: number;
  couponDiscountPoisha: number;
  netSubtotalPoisha: number;
  paidUnits: number;
  physicalUnits: number;
  coupon: {
    revisionId: string;
    applied: boolean;
    reason: "minimum" | "inapplicable" | "no-saving" | null;
  } | null;
  gift: { revisionId: string; variantId: string; quantity: 1 } | null;
  giftIssue: "empty" | "minimum" | "stock" | null;
  lines: {
    variantId: string;
    quantity: number;
    unitPricePoisha: number;
    subtotalPoisha: number;
    discountPoisha: number;
    netSubtotalPoisha: number;
    campaignRevisionId: string | null;
    couponRevisionId: string | null;
  }[];
};
const cartLineSchema = z.strictObject({
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(10),
  unitPricePoisha: z.number().int().min(0).max(MAX_POISHA).nullable(),
  observedPricePoisha: z.number().int().min(0).max(MAX_POISHA).nullable(),
  stock: z.number().int().nonnegative(),
  availability: z.enum(["in_stock", "out_of_stock", "pre_order"]).nullable(),
});
type CartInput = { kind: "cart"; lines: z.infer<typeof cartLineSchema>[] };
type CartPrice = {
  subtotalPoisha: number;
  units: number;
  lines: {
    variantId: string;
    unitPricePoisha: number | null;
    lineTotalPoisha: number | null;
    issue: "unavailable" | "pre-order" | "stock" | "quantity" | null;
    priceChanged: boolean;
    maxQuantity: number;
  }[];
};

const checkoutSchema = z.strictObject({
  kind: z.literal("checkout"),
  lines: z.array(cartLineSchema).min(1).max(100),
  deliveryPoisha: z.number().int().min(0).max(MAX_POISHA),
  vatMode: z.enum(["none", "inclusive", "exclusive"]),
  deliveryVatMode: z.enum(["none", "inclusive", "exclusive"]),
  vatRateBps: z.number().int().min(0).max(10000),
});
type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutPrice = {
  subtotalPoisha: number;
  deliveryPoisha: number;
  vatPoisha: number;
  addedVatPoisha: number;
  totalPoisha: number;
  units: number;
  lines: {
    variantId: string;
    quantity: number;
    unitPricePoisha: number;
    subtotalPoisha: number;
    vatPoisha: number;
    addedVatPoisha: number;
    totalPoisha: number;
  }[];
};

/** The sole price calculation entry: all callers supply server-resolved current publications. */
export function price(input: CatalogInput): CatalogPrice;
export function price(input: CartInput): CartPrice;
export function price(input: CheckoutInput): CheckoutPrice;
export function price(input: OfferPriceInput): OfferPrice;
export function price(
  input: unknown,
): CatalogPrice | CartPrice | CheckoutPrice | OfferPrice {
  const kind = z
    .object({ kind: z.enum(["catalog", "cart", "checkout", "offers"]) })
    .parse(input).kind;
  if (kind === "offers") {
    const offer = offersSchema.parse(input);
    if (
      new Set(offer.lines.map((line) => line.variantId)).size !==
      offer.lines.length
    )
      throw new Error("Duplicate cart option.");
    const bounded = (value: bigint) => {
      if (value < 0n || value > BigInt(MAX_POISHA))
        throw new RangeError("Order amount exceeds the supported limit.");
      return Number(value);
    };
    const percentage = (base: bigint, bps: number) =>
      (base * BigInt(bps) + 5000n) / 10000n;
    const prepared = offer.lines.map((line) => {
      if (
        new Set(line.campaigns.map((rule) => rule.revisionId)).size !==
        line.campaigns.length
      )
        throw new Error("Duplicate campaign revision.");
      const base = BigInt(line.unitPricePoisha) * BigInt(line.quantity);
      bounded(base);
      let saving = 0n;
      let campaignRevisionId: string | null = null;
      for (const rule of line.campaigns) {
        const candidate = percentage(base, rule.percentBps);
        if (
          candidate > saving ||
          (candidate > 0n &&
            candidate === saving &&
            (campaignRevisionId === null ||
              rule.revisionId < campaignRevisionId))
        ) {
          saving = candidate;
          campaignRevisionId = rule.revisionId;
        }
      }
      return { line, base, saving, campaignRevisionId, couponSaving: 0n };
    });
    const base = prepared.reduce((sum, line) => sum + line.base, 0n);
    const campaignNet = prepared.reduce(
      (sum, line) => sum + line.base - line.saving,
      0n,
    );
    bounded(base);
    bounded(campaignNet);
    const coupon = offer.coupon;
    let couponIssue: "minimum" | "inapplicable" | "no-saving" | null = null;
    if (coupon) {
      const categories = new Set(coupon.categoryIds);
      const eligible = prepared.filter(
        ({ line }) =>
          !categories.size || line.categoryIds.some((id) => categories.has(id)),
      );
      const eligibleBase = eligible.reduce((sum, line) => sum + line.base, 0n);
      if (campaignNet < BigInt(coupon.minimumSubtotalPoisha))
        couponIssue = "minimum";
      else if (!eligible.length) couponIssue = "inapplicable";
      else if (coupon.kind === "percentage") {
        for (const line of eligible)
          line.couponSaving = percentage(line.base, coupon.percentBps);
      } else if (eligibleBase > 0n) {
        const budget =
          BigInt(coupon.amountPoisha) < eligibleBase
            ? BigInt(coupon.amountPoisha)
            : eligibleBase;
        const remainders = eligible
          .map((line) => {
            const weighted = budget * line.base;
            line.couponSaving = weighted / eligibleBase;
            return { line, remainder: weighted % eligibleBase };
          })
          .sort((a, b) =>
            a.remainder === b.remainder
              ? a.line.line.variantId < b.line.line.variantId
                ? -1
                : 1
              : a.remainder > b.remainder
                ? -1
                : 1,
          );
        let left =
          budget - eligible.reduce((sum, line) => sum + line.couponSaving, 0n);
        for (const row of remainders) {
          if (left === 0n) break;
          row.line.couponSaving++;
          left--;
        }
      }
    }
    let campaignSaving = 0n;
    let couponSaving = 0n;
    const lines = prepared.map(
      ({ line, base, saving, campaignRevisionId, couponSaving: code }) => {
        // Keep the campaign on a tie: using a code must add an actual benefit.
        const useCode = code > saving;
        const chosen = useCode ? code : saving;
        if (useCode) couponSaving += chosen;
        else campaignSaving += chosen;
        return {
          variantId: line.variantId,
          quantity: line.quantity,
          unitPricePoisha: line.unitPricePoisha,
          subtotalPoisha: bounded(base),
          discountPoisha: bounded(chosen),
          netSubtotalPoisha: bounded(base - chosen),
          campaignRevisionId: useCode ? null : campaignRevisionId,
          couponRevisionId: useCode ? coupon!.revisionId : null,
        };
      },
    );
    if (coupon && couponIssue === null && couponSaving === 0n)
      couponIssue = "no-saving";
    const discount = campaignSaving + couponSaving;
    const net = base - discount;
    const paidUnits = offer.lines.reduce((sum, line) => sum + line.quantity, 0);
    let gift: OfferPrice["gift"] = null;
    let giftIssue: OfferPrice["giftIssue"] = null;
    if (offer.gift) {
      const paidGiftQuantity =
        offer.lines.find((line) => line.variantId === offer.gift!.variantId)
          ?.quantity ?? 0;
      if (!paidUnits) giftIssue = "empty";
      else if (
        offer.gift.minimumNetSubtotalPoisha !== null &&
        net < BigInt(offer.gift.minimumNetSubtotalPoisha)
      )
        giftIssue = "minimum";
      else if (offer.gift.stock <= paidGiftQuantity) giftIssue = "stock";
      else
        gift = {
          revisionId: offer.gift.revisionId,
          variantId: offer.gift.variantId,
          quantity: 1,
        };
    }
    return {
      baseSubtotalPoisha: bounded(base),
      campaignSubtotalPoisha: bounded(campaignNet),
      discountPoisha: bounded(discount),
      campaignDiscountPoisha: bounded(campaignSaving),
      couponDiscountPoisha: bounded(couponSaving),
      netSubtotalPoisha: bounded(net),
      paidUnits,
      physicalUnits: paidUnits + (gift ? 1 : 0),
      coupon: coupon
        ? {
            revisionId: coupon.revisionId,
            applied: couponSaving > 0n,
            reason: couponIssue,
          }
        : null,
      gift,
      giftIssue,
      lines,
    };
  }
  if (kind === "checkout") {
    const checkout = checkoutSchema.parse(input);
    const cart = price({ kind: "cart", lines: checkout.lines });
    if (cart.lines.some((line) => line.issue !== null))
      throw new RangeError(
        "Review unavailable items or quantities in your cart.",
      );
    const bounded = (amount: bigint) => {
      if (amount < 0n || amount > BigInt(MAX_POISHA))
        throw new RangeError("Order amount exceeds the supported limit.");
      return Number(amount);
    };
    // Half up once per complete line, including the delivery line.
    const tax = (amount: number, mode: CheckoutInput["vatMode"]) => {
      if (mode === "none") return 0;
      const denominator =
        mode === "inclusive" ? 10000n + BigInt(checkout.vatRateBps) : 10000n;
      return bounded(
        (BigInt(amount) * BigInt(checkout.vatRateBps) * 2n + denominator) /
          (2n * denominator),
      );
    };
    let vat = BigInt(tax(checkout.deliveryPoisha, checkout.deliveryVatMode));
    let added = checkout.deliveryVatMode === "exclusive" ? vat : 0n;
    const lines = cart.lines.map((line, index) => {
      const subtotalPoisha = line.lineTotalPoisha!;
      const vatPoisha = tax(subtotalPoisha, checkout.vatMode);
      const addedVatPoisha = checkout.vatMode === "exclusive" ? vatPoisha : 0;
      vat += BigInt(vatPoisha);
      added += BigInt(addedVatPoisha);
      return {
        variantId: line.variantId,
        quantity: checkout.lines[index].quantity,
        unitPricePoisha: line.unitPricePoisha!,
        subtotalPoisha,
        vatPoisha,
        addedVatPoisha,
        totalPoisha: bounded(BigInt(subtotalPoisha) + BigInt(addedVatPoisha)),
      };
    });
    return {
      lines,
      units: cart.units,
      subtotalPoisha: cart.subtotalPoisha,
      deliveryPoisha: checkout.deliveryPoisha,
      vatPoisha: bounded(vat),
      addedVatPoisha: bounded(added),
      totalPoisha: bounded(
        BigInt(cart.subtotalPoisha) + BigInt(checkout.deliveryPoisha) + added,
      ),
    };
  }
  if (kind === "cart") {
    const cart = z
      .strictObject({
        kind: z.literal("cart"),
        lines: z.array(cartLineSchema).max(100),
      })
      .parse(input);
    if (
      new Set(cart.lines.map((line) => line.variantId)).size !==
      cart.lines.length
    )
      throw new Error("Duplicate cart option.");
    let subtotal = 0n;
    let units = 0;
    const lines = cart.lines.map((line) => {
      units += line.quantity;
      const maxQuantity =
        line.availability === "in_stock" && line.unitPricePoisha !== null
          ? Math.min(10, line.stock)
          : 0;
      const issue =
        line.unitPricePoisha === null
          ? ("unavailable" as const)
          : line.availability === "pre_order"
            ? ("pre-order" as const)
            : line.availability !== "in_stock" || line.stock === 0
              ? ("stock" as const)
              : line.quantity > maxQuantity
                ? ("quantity" as const)
                : null;
      const total =
        issue === null
          ? BigInt(line.unitPricePoisha!) * BigInt(line.quantity)
          : null;
      if (total !== null) subtotal += total;
      if (subtotal > BigInt(MAX_POISHA))
        throw new RangeError(
          "Cart amount exceeds the supported limit. Reduce the quantity.",
        );
      return {
        variantId: line.variantId,
        unitPricePoisha: line.unitPricePoisha,
        lineTotalPoisha: total === null ? null : Number(total),
        issue,
        maxQuantity,
        priceChanged:
          line.observedPricePoisha !== null &&
          line.unitPricePoisha !== null &&
          line.observedPricePoisha !== line.unitPricePoisha,
      };
    });
    return { subtotalPoisha: Number(subtotal), units, lines };
  }
  const value = z
    .object({
      kind: z.literal("catalog"),
      pricePoisha: z.number(),
      compareAtPricePoisha: z.number().nullable(),
    })
    .strict()
    .parse(input);
  const catalog = catalogPriceSchema.parse({
    pricePoisha: value.pricePoisha,
    compareAtPricePoisha: value.compareAtPricePoisha,
  });
  const original = catalog.compareAtPricePoisha;
  const discountPercent =
    original === null
      ? 0
      : Number(
          (BigInt(original - catalog.pricePoisha) * 100n * 2n +
            BigInt(original)) /
            (BigInt(original) * 2n),
        );
  return {
    effectivePricePoisha: catalog.pricePoisha,
    originalPricePoisha: original,
    discountPercent,
  };
}
