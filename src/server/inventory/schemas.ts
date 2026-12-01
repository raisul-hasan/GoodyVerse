import { z } from "zod";
import { MAX_POISHA } from "../../lib/money";
export const inventoryInputSchema = z
  .strictObject({
    variantId: z.uuid(),
    submissionKey: z.uuid(),
    delta: z
      .number()
      .int()
      .min(-MAX_POISHA)
      .max(MAX_POISHA)
      .refine((value) => value !== 0, "Enter a nonzero stock change."),
    reason: z.enum(["restock", "adjustment", "write_off"]),
    note: z.string().trim().min(1, "Explain this stock change.").max(1000),
  })
  .superRefine((value, context) => {
    if (
      (value.reason === "restock" && value.delta < 0) ||
      (value.reason === "write_off" && value.delta > 0)
    )
      context.addIssue({
        code: "custom",
        path: ["delta"],
        message: "Restocks add stock; write-offs remove stock.",
      });
  });
