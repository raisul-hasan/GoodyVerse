import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { checkoutInputSchema } from "../../src/server/checkout/schemas";
describe("strict checkout boundaries", () => {
  const input = () => ({
    cartVersion: 0,
    contact: { name: "Technical fixture", phone: "+8801700000000", email: "" },
    address: {
      addressLine: "Technical fixture address",
      postalCode: "",
      areaId: randomUUID(),
    },
    paymentMethod: "cod",
    acceptPolicies: true,
  });
  it("normalizes phone and rejects untrusted authority, money, invalid contact or absent consent", () => {
    expect(checkoutInputSchema.parse(input()).contact.phone).toBe(
      "01700000000",
    );
    for (const value of [
      { ...input(), totalPoisha: 1 },
      { ...input(), userId: randomUUID() },
      { ...input(), acceptPolicies: false },
      { ...input(), contact: { ...input().contact, phone: "bad" } },
      { ...input(), contact: { ...input().contact, name: "\u0000x" } },
      { ...input(), paymentMethod: "card" },
    ])
      expect(checkoutInputSchema.safeParse(value).success).toBe(false);
  });
});
