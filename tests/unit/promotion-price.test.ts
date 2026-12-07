import { describe, expect, it } from "vitest";
import { price, type OfferPriceInput } from "../../src/server/pricing";
import { MAX_POISHA } from "../../src/lib/money";

const id = (n: number) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const line = (n = 1, amount = 100, quantity = 1) => ({
  variantId: id(n),
  unitPricePoisha: amount,
  quantity,
});
const code = (amountPoisha = 20) => ({
  kind: "fixed" as const,
  revisionId: id(100),
  amountPoisha,
  minimumSubtotalPoisha: 0,
  categoryIds: [] as string[],
});
const quote = (input: Omit<OfferPriceInput, "kind">) =>
  price({ kind: "offers", ...input });

describe("canonical offer line amounts", () => {
  it("rounds percent once per full line and chooses the best single campaign", () => {
    const result = quote({
      lines: [
        {
          ...line(1, 1, 3),
          campaigns: [
            { revisionId: id(5), percentBps: 2500 },
            { revisionId: id(4), percentBps: 5000 },
          ],
        },
      ],
    });
    expect(result.lines[0]).toMatchObject({
      subtotalPoisha: 3,
      discountPoisha: 2,
      netSubtotalPoisha: 1,
      campaignRevisionId: id(4),
      couponRevisionId: null,
    });
    expect(result.netSubtotalPoisha).toBe(1);
  });
  it("uses deterministic campaign ties and does not spend a code on an equal price", () => {
    const result = quote({
      lines: [
        {
          ...line(),
          campaigns: [
            { revisionId: id(8), percentBps: 2000 },
            { revisionId: id(7), percentBps: 2000 },
          ],
        },
      ],
      coupon: code(),
    });
    expect(result.lines[0].campaignRevisionId).toBe(id(7));
    expect(result.coupon).toEqual({
      revisionId: id(100),
      applied: false,
      reason: "no-saving",
    });
    expect(result.discountPoisha).toBe(20);
  });
  it("allocates a fixed amount exactly with stable largest-remainder ties", () => {
    const result = quote({
      lines: [line(3, 2), line(1, 2), line(2, 2)],
      coupon: code(1),
    });
    expect(result.lines.map((row) => row.discountPoisha)).toEqual([0, 1, 0]);
    expect(result.couponDiscountPoisha).toBe(1);
    expect(result.netSubtotalPoisha).toBe(5);
  });
  it("compares each allocated share with its campaign without stacking or reassigning", () => {
    const result = quote({
      lines: [
        {
          ...line(1, 100),
          campaigns: [{ revisionId: id(10), percentBps: 5000 }],
        },
        line(2, 900),
      ],
      coupon: code(100),
    });
    expect(result.lines.map((row) => row.discountPoisha)).toEqual([50, 90]);
    expect(result.campaignDiscountPoisha).toBe(50);
    expect(result.couponDiscountPoisha).toBe(90);
    expect(result.netSubtotalPoisha).toBe(860);
  });
  it("caps a fixed amount and allocates only to eligible categories", () => {
    const result = quote({
      lines: [{ ...line(1, 5), categoryIds: [id(70)] }, line(2, 20)],
      coupon: { ...code(100), categoryIds: [id(70)] },
    });
    expect(result.lines.map((row) => row.discountPoisha)).toEqual([5, 0]);
    expect(result.couponDiscountPoisha).toBe(5);
    expect(result.netSubtotalPoisha).toBe(20);
  });
  it("evaluates minimum spend after campaigns and before coupon/VAT/delivery", () => {
    const result = quote({
      lines: [
        { ...line(), campaigns: [{ revisionId: id(8), percentBps: 5000 }] },
      ],
      coupon: { ...code(90), minimumSubtotalPoisha: 60 },
    });
    expect(result.campaignSubtotalPoisha).toBe(50);
    expect(result.coupon?.reason).toBe("minimum");
    expect(result.couponDiscountPoisha).toBe(0);
    expect(result.netSubtotalPoisha).toBe(50);
  });
  it("distinguishes category exclusion from a zero-benefit code", () => {
    expect(
      quote({ lines: [line()], coupon: { ...code(), categoryIds: [id(71)] } })
        .coupon?.reason,
    ).toBe("inapplicable");
    expect(quote({ lines: [line(1, 0)], coupon: code() }).coupon?.reason).toBe(
      "no-saving",
    );
  });
  it("supports exact full percentage discounts at the money bound", () => {
    const result = quote({
      lines: [line(1, MAX_POISHA)],
      coupon: {
        kind: "percentage",
        revisionId: id(101),
        percentBps: 10000,
        minimumSubtotalPoisha: 0,
        categoryIds: [],
      },
    });
    expect(result.discountPoisha).toBe(MAX_POISHA);
    expect(result.netSubtotalPoisha).toBe(0);
    expect(result.coupon?.applied).toBe(true);
  });
  it("qualifies gifts from net paid items and accounts for a shared purchased SKU", () => {
    const gift = {
      revisionId: id(90),
      variantId: id(1),
      stock: 3,
      minimumNetSubtotalPoisha: null,
    };
    const input = { lines: [line(1, 100, 2)], gift };
    expect(quote(input)).toMatchObject({
      paidUnits: 2,
      physicalUnits: 3,
      giftIssue: null,
      gift: { revisionId: id(90), variantId: id(1), quantity: 1 },
    });
    expect(quote({ ...input, gift: { ...gift, stock: 2 } })).toMatchObject({
      gift: null,
      giftIssue: "stock",
      physicalUnits: 2,
    });
    expect(
      quote({
        ...input,
        coupon: code(150),
        gift: { ...gift, minimumNetSubtotalPoisha: 100 },
      }),
    ).toMatchObject({
      gift: null,
      giftIssue: "minimum",
      netSubtotalPoisha: 50,
    });
    expect(quote({ lines: [], gift })).toMatchObject({
      gift: null,
      giftIssue: "empty",
      physicalUnits: 0,
    });
  });
  it("rejects overflow, duplicate facts, fractional inputs and unknown authority", () => {
    expect(() => quote({ lines: [line(1, MAX_POISHA, 2)] })).toThrow(
      "supported limit",
    );
    expect(() => quote({ lines: [line(), line()] })).toThrow("Duplicate cart");
    expect(() =>
      quote({
        lines: [
          {
            ...line(),
            campaigns: [
              { revisionId: id(1), percentBps: 100 },
              { revisionId: id(1), percentBps: 200 },
            ],
          },
        ],
      }),
    ).toThrow("Duplicate campaign");
    expect(() => quote({ lines: [line(1, 1.5)] })).toThrow();
    expect(() =>
      quote({ lines: [line()], coupon: { ...code(), amountPoisha: -1 } }),
    ).toThrow();
    const untrusted = {
      kind: "offers" as const,
      lines: [],
      coupon: null,
      gift: null,
      totalPoisha: 0,
    };
    expect(() => price(untrusted)).toThrow();
  });
});
