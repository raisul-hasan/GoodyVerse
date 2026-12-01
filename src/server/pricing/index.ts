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

/** The sole pricing entry. This batch supplies catalog prices only; commerce is not implemented. */
export function priceCatalogVariant(input: unknown) {
  const price = catalogPriceSchema.parse(input);
  const original = price.compareAtPricePoisha;
  const discountPercent =
    original === null
      ? 0
      : Number(
          (BigInt(original - price.pricePoisha) * 100n * 2n +
            BigInt(original)) /
            (BigInt(original) * 2n),
        );
  return {
    effectivePricePoisha: price.pricePoisha,
    originalPricePoisha: original,
    discountPercent,
  };
}
