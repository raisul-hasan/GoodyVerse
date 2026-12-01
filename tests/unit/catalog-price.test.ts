import { describe, expect, it } from "vitest";
import { priceCatalogVariant } from "../../src/server/pricing";
import { MAX_POISHA } from "../../src/lib/money";

describe("sole catalog pricing entry", () => {
  it("returns only the saved selling price when there is no comparison", () => {
    expect(
      priceCatalogVariant({ pricePoisha: 12345, compareAtPricePoisha: null }),
    ).toEqual({
      effectivePricePoisha: 12345,
      originalPricePoisha: null,
      discountPercent: 0,
    });
  });
  it("rounds the comparison badge half up with integer arithmetic", () => {
    expect(
      priceCatalogVariant({ pricePoisha: 199, compareAtPricePoisha: 200 })
        .discountPercent,
    ).toBe(1);
    expect(
      priceCatalogVariant({ pricePoisha: 201, compareAtPricePoisha: 300 })
        .discountPercent,
    ).toBe(33);
    expect(
      priceCatalogVariant({ pricePoisha: 0, compareAtPricePoisha: MAX_POISHA })
        .discountPercent,
    ).toBe(100);
  });
  it.each([-1, 0.5, MAX_POISHA + 1, NaN, Infinity])(
    "rejects invalid poisha %s",
    (pricePoisha) => {
      expect(() =>
        priceCatalogVariant({ pricePoisha, compareAtPricePoisha: null }),
      ).toThrow();
    },
  );
  it("rejects a compare-at price that does not exceed the selling price", () => {
    expect(() =>
      priceCatalogVariant({ pricePoisha: 200, compareAtPricePoisha: 200 }),
    ).toThrow();
  });
});
