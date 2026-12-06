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
export function price(
  input: unknown,
): CatalogPrice | CartPrice | CheckoutPrice {
  const kind = z
    .object({ kind: z.enum(["catalog", "cart", "checkout"]) })
    .parse(input).kind;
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
