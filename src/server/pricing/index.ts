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

/** The sole price calculation entry: all callers supply server-resolved current publications. */
export function price(input: CatalogInput): CatalogPrice;
export function price(input: CartInput): CartPrice;
export function price(input: unknown): CatalogPrice | CartPrice {
  const kind = z
    .object({ kind: z.enum(["catalog", "cart"]) })
    .parse(input).kind;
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
