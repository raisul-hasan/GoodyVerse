import { describe, expect, it } from "vitest";
import {
  emptyCampaignDraft,
  emptyCouponDraft,
  emptyGiftDraft,
  campaignDraftSchema,
  couponDraftSchema,
  giftDraftSchema,
  campaignPublishSchema,
  couponPublishSchema,
  giftPublishSchema,
  promoCodeSchema,
} from "../../src/server/promotions/schemas";
const dates = {
  startsAt: "2026-12-07T00:00:00.000Z",
  endsAt: "2026-12-08T00:00:00.000Z",
};
describe("offer drafts and publication contracts", () => {
  it("allows incomplete drafts without allowing them to publish", () => {
    const rows = [
      [campaignDraftSchema, campaignPublishSchema, emptyCampaignDraft()],
      [couponDraftSchema, couponPublishSchema, emptyCouponDraft()],
      [giftDraftSchema, giftPublishSchema, emptyGiftDraft()],
    ] as const;
    for (const [draft, publication, value] of rows) {
      expect(draft.safeParse(value).success).toBe(true);
      expect(publication.safeParse(value).success).toBe(false);
    }
  });
  it("requires matching complete coverage and ordered dates", () => {
    const value = {
      ...emptyCampaignDraft(),
      ...dates,
      name: "Technical offer",
      percentBps: 1000,
      coverage: "all" as const,
    };
    expect(campaignPublishSchema.safeParse(value).success).toBe(true);
    expect(
      campaignPublishSchema.safeParse({
        ...value,
        productIds: ["00000000-0000-4000-8000-000000000001"],
      }).success,
    ).toBe(false);
    expect(
      campaignPublishSchema.safeParse({ ...value, endsAt: value.startsAt })
        .success,
    ).toBe(false);
  });
  it("normalizes code identity and rejects ambiguous discount authority", () => {
    expect(promoCodeSchema.parse("  tech-20 ")).toBe("TECH-20");
    expect(promoCodeSchema.safeParse("<script>").success).toBe(false);
    const value = {
      ...emptyCouponDraft(),
      ...dates,
      name: "Technical code",
      code: "TECH",
      discountKind: "percentage" as const,
      percentBps: 1000,
      minimumSubtotalPoisha: 0,
    };
    expect(couponPublishSchema.safeParse(value).success).toBe(true);
    expect(
      couponPublishSchema.safeParse({ ...value, amountPoisha: 10 }).success,
    ).toBe(false);
  });
  it("requires explicit gift eligibility rather than inventing a default", () => {
    const value = {
      ...emptyGiftDraft(),
      ...dates,
      name: "Technical gift",
      copy: "A real selected gift.",
      variantId: "00000000-0000-4000-8000-000000000001",
      trigger: "every-order" as const,
    };
    expect(giftPublishSchema.safeParse(value).success).toBe(true);
    expect(
      giftPublishSchema.safeParse({ ...value, minimumNetSubtotalPoisha: 100 })
        .success,
    ).toBe(false);
    expect(
      giftPublishSchema.safeParse({ ...value, trigger: "minimum" }).success,
    ).toBe(false);
  });
});
