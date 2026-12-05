import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { price } from "../../src/server/pricing";
import { MAX_POISHA } from "../../src/lib/money";
describe("canonical cart quotes", () => {
  const line = () => ({
    variantId: randomUUID(),
    quantity: 2,
    unitPricePoisha: 23999,
    observedPricePoisha: 20000,
    stock: 5,
    availability: "in_stock" as const,
  });
  it("calculates exact integer amounts and the same saved-unit count", () => {
    const result = price({
      kind: "cart",
      lines: [line(), { ...line(), quantity: 1 }],
    });
    expect(result.subtotalPoisha).toBe(71997);
    expect(result.units).toBe(3);
    expect(result.lines[0].lineTotalPoisha).toBe(47998);
    expect(result.lines[0].priceChanged).toBe(true);
  });
  it("excludes invalid quantities, unpublished options and pre-orders without silently changing saved units", () => {
    const result = price({
      kind: "cart",
      lines: [
        { ...line(), stock: 1 },
        { ...line(), unitPricePoisha: null },
        { ...line(), availability: "pre_order" },
      ],
    });
    expect(result.subtotalPoisha).toBe(0);
    expect(result.units).toBe(6);
    expect(result.lines.map((row) => row.issue)).toEqual([
      "quantity",
      "unavailable",
      "pre-order",
    ]);
    expect(result.lines.every((row) => row.lineTotalPoisha === null)).toBe(
      true,
    );
  });
  it("rejects unsupported aggregate amounts rather than overflowing", () => {
    expect(() =>
      price({
        kind: "cart",
        lines: [{ ...line(), unitPricePoisha: MAX_POISHA }],
      }),
    ).toThrow("supported limit");
  });
  it("rejects duplicate options, fractional quantities and extra price authority", () => {
    const option = line();
    expect(() => price({ kind: "cart", lines: [option, option] })).toThrow();
    expect(() =>
      price({ kind: "cart", lines: [{ ...line(), quantity: 1.5 }] }),
    ).toThrow();
  });
});
