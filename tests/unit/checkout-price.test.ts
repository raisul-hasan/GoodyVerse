import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { price } from "../../src/server/pricing";
import { MAX_POISHA } from "../../src/lib/money";

const line = (unitPricePoisha = 10000, quantity = 2) => ({
  variantId: randomUUID(),
  unitPricePoisha,
  quantity,
  observedPricePoisha: unitPricePoisha,
  stock: 10,
  availability: "in_stock" as const,
});
const modes = ["none", "inclusive", "exclusive"] as const;
describe("single canonical checkout calculation", () => {
  for (const vatMode of modes)
    for (const deliveryVatMode of modes)
      it(`calculates ${vatMode} item VAT and ${deliveryVatMode} delivery VAT`, () => {
        const result = price({
          kind: "checkout",
          lines: [line()],
          deliveryPoisha: 1000,
          vatMode,
          deliveryVatMode,
          vatRateBps: 1000,
        });
        const itemsTax =
          vatMode === "none" ? 0 : vatMode === "inclusive" ? 1818 : 2000;
        const deliveryTax =
          deliveryVatMode === "none"
            ? 0
            : deliveryVatMode === "inclusive"
              ? 91
              : 100;
        expect(result).toMatchObject({
          subtotalPoisha: 20000,
          deliveryPoisha: 1000,
          vatPoisha: itemsTax + deliveryTax,
          addedVatPoisha:
            (vatMode === "exclusive" ? 2000 : 0) +
            (deliveryVatMode === "exclusive" ? 100 : 0),
          units: 2,
        });
        expect(result.totalPoisha).toBe(21000 + result.addedVatPoisha);
        expect(result.lines[0]).toMatchObject({
          unitPricePoisha: 10000,
          subtotalPoisha: 20000,
          vatPoisha: itemsTax,
        });
      });
  it("rounds half up once per line rather than once per unit or after aggregating", () => {
    const result = price({
      kind: "checkout",
      lines: [line(5, 2), line(5, 1)],
      deliveryPoisha: 5,
      vatMode: "exclusive",
      deliveryVatMode: "exclusive",
      vatRateBps: 1000,
    });
    expect(result.lines.map((item) => item.vatPoisha)).toEqual([1, 1]);
    expect(result.vatPoisha).toBe(3);
    expect(result.totalPoisha).toBe(23);
  });
  it("supports zero VAT and exact one hundred percent inclusive tax", () => {
    const result = price({
      kind: "checkout",
      lines: [line(1, 1)],
      deliveryPoisha: 0,
      vatMode: "inclusive",
      deliveryVatMode: "none",
      vatRateBps: 10000,
    });
    expect(result.totalPoisha).toBe(1);
    expect(result.vatPoisha).toBe(1);
    expect(result.addedVatPoisha).toBe(0);
  });
  it("rejects delivery and added VAT overflow without a partial payable total", () => {
    const base = {
      kind: "checkout" as const,
      lines: [line(MAX_POISHA, 1)],
      deliveryPoisha: 0,
      vatMode: "exclusive" as const,
      deliveryVatMode: "none" as const,
      vatRateBps: 1,
    };
    expect(() => price(base)).toThrow("supported limit");
    expect(() => price({ ...base, vatRateBps: 0, deliveryPoisha: 1 })).toThrow(
      "supported limit",
    );
  });
  it("rejects unavailable, pre-order, overstock, duplicate and malformed lines", () => {
    const item = line();
    const base = {
      kind: "checkout" as const,
      lines: [item],
      deliveryPoisha: 0,
      vatMode: "none" as const,
      deliveryVatMode: "none" as const,
      vatRateBps: 0,
    };
    for (const lines of [
      [{ ...item, stock: 1 }],
      [{ ...item, unitPricePoisha: null }],
      [{ ...item, availability: "pre_order" as const }],
      [item, item],
      [],
    ])
      expect(() => price({ ...base, lines })).toThrow();
    expect(() => price({ ...base, vatRateBps: 0.1 })).toThrow();
    expect(() => price({ ...base, deliveryPoisha: -1 })).toThrow();
  });
});
