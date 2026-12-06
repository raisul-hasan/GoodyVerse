import { z } from "zod";
import { MAX_POISHA } from "../../lib/money";
z.config({ jitless: true });
export const versionSchema = z.number().int().min(0).max(2_147_483_646);
export const poishaSchema = z.number().int().min(0).max(MAX_POISHA);
export const vatModeSchema = z.enum(["none", "inclusive", "exclusive"]);
const fields = {
  firstOrderNumber: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  vatMode: vatModeSchema,
  vatRateBps: z.number().int().min(0).max(10000),
  deliveryVatMode: vatModeSchema,
  codOpenOrderLimit: z.number().int().min(1).max(100),
  codHighValueRule: z.enum(["none", "call", "decline"]),
  codHighValueThresholdPoisha: poishaSchema.nullable(),
  manualConfirmationReady: z.literal(true),
  termsPageId: z.uuid(),
  returnsPageId: z.uuid(),
};
export const policyDraftSchema = z.strictObject({
  firstOrderNumber: fields.firstOrderNumber.nullable(),
  vatMode: fields.vatMode.nullable(),
  vatRateBps: fields.vatRateBps.nullable(),
  deliveryVatMode: fields.deliveryVatMode.nullable(),
  codOpenOrderLimit: fields.codOpenOrderLimit.nullable(),
  codHighValueRule: fields.codHighValueRule.nullable(),
  codHighValueThresholdPoisha: fields.codHighValueThresholdPoisha,
  manualConfirmationReady: z.boolean().nullable(),
  termsPageId: fields.termsPageId.nullable(),
  returnsPageId: fields.returnsPageId.nullable(),
});
export const policySchema = z
  .strictObject(fields)
  .superRefine((value, context) => {
    if (
      value.vatMode === "none" &&
      (value.vatRateBps !== 0 || value.deliveryVatMode !== "none")
    )
      context.addIssue({
        code: "custom",
        path: ["vatMode"],
        message:
          "When VAT is not added, select no delivery VAT and a zero rate.",
      });
    if (
      (value.codHighValueRule === "none") !==
      (value.codHighValueThresholdPoisha === null)
    )
      context.addIssue({
        code: "custom",
        path: ["codHighValueThresholdPoisha"],
        message:
          "Enter a threshold for the selected high-value COD rule; leave it empty only when that rule is disabled.",
      });
  });
export type PolicyDraft = z.infer<typeof policyDraftSchema>;
export type CommercePolicyData = z.infer<typeof policySchema>;
export const emptyPolicyDraft: PolicyDraft = {
  firstOrderNumber: null,
  vatMode: null,
  vatRateBps: null,
  deliveryVatMode: null,
  codOpenOrderLimit: null,
  codHighValueRule: null,
  codHighValueThresholdPoisha: null,
  manualConfirmationReady: null,
  termsPageId: null,
  returnsPageId: null,
};
export const savePolicySchema = z.strictObject({
  version: versionSchema,
  data: policyDraftSchema,
});
export const publishPolicySchema = z.strictObject({
  version: versionSchema,
  operation: z.enum(["publish", "unpublish"]),
});
/** Decimal percent conversion is exact; payable tax is calculated only by pricing. */
export function parsePercentToBps(input: string): number {
  const value = input.trim();
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(value))
    throw new RangeError(
      "Enter a percentage from 0 to 100 with at most two decimal places.",
    );
  const [whole, fraction = ""] = value.split(".");
  const bps = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (bps > 10000n) throw new RangeError("Enter a percentage from 0 to 100.");
  return Number(bps);
}
