import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import {
  emptyPolicyDraft,
  policyDraftSchema,
  policySchema,
  parsePercentToBps,
} from "../../src/server/commerce/schemas";
const ready = () => ({
  firstOrderNumber: 1000,
  vatMode: "none" as const,
  vatRateBps: 0,
  deliveryVatMode: "none" as const,
  codOpenOrderLimit: 2,
  codHighValueRule: "none" as const,
  codHighValueThresholdPoisha: null,
  manualConfirmationReady: true as const,
  termsPageId: randomUUID(),
  returnsPageId: randomUUID(),
});
describe("deliberate checkout policy publication", () => {
  it("saves incomplete drafts while requiring real publication choices", () => {
    expect(policyDraftSchema.safeParse(emptyPolicyDraft).success).toBe(true);
    expect(policySchema.safeParse(emptyPolicyDraft).success).toBe(false);
    expect(
      Object.values(emptyPolicyDraft).every((value) => value === null),
    ).toBe(true);
  });
  it("accepts explicit complete policy values and rejects unknown authority fields", () => {
    expect(policySchema.safeParse(ready()).success).toBe(true);
    expect(policySchema.safeParse({ ...ready(), role: "admin" }).success).toBe(
      false,
    );
    expect(
      policySchema.safeParse({ ...ready(), manualConfirmationReady: false })
        .success,
    ).toBe(false);
  });
  it("requires VAT/delivery and high-value choices to agree", () => {
    expect(
      policySchema.safeParse({ ...ready(), vatRateBps: 500 }).success,
    ).toBe(false);
    expect(
      policySchema.safeParse({ ...ready(), deliveryVatMode: "exclusive" })
        .success,
    ).toBe(false);
    expect(
      policySchema.safeParse({ ...ready(), codHighValueRule: "call" }).success,
    ).toBe(false);
    expect(
      policySchema.safeParse({ ...ready(), codHighValueThresholdPoisha: 100 })
        .success,
    ).toBe(false);
    expect(
      policySchema.safeParse({
        ...ready(),
        codHighValueRule: "call",
        codHighValueThresholdPoisha: 100,
      }).success,
    ).toBe(true);
  });
  it("converts exact percent text without money or floating point arithmetic", () => {
    expect(parsePercentToBps("7.25")).toBe(725);
    expect(parsePercentToBps("0")).toBe(0);
    expect(parsePercentToBps("100")).toBe(10000);
    for (const value of ["-1", "100.01", "1.001", "1e2", ""])
      expect(() => parsePercentToBps(value)).toThrow();
  });
});
