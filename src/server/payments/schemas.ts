import { z } from "zod";
import { versionSchema, poishaSchema } from "../commerce/schemas";
z.config({ jitless: true });
export const codSettlementSchema = z.strictObject({
  id: z.uuid(),
  version: versionSchema,
  requestId: z.uuid(),
  amountPoisha: poishaSchema,
  reference: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value)),
});
