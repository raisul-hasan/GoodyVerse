import "server-only";
import { z } from "zod";
import type { Prisma } from "../db/client";
import { MAX_POISHA } from "../../lib/money";
import { CatalogError } from "../catalog/schemas";

const movementSchema = z
  .strictObject({
    variantId: z.uuid(),
    submissionKey: z.uuid(),
    delta: z
      .number()
      .int()
      .min(-MAX_POISHA)
      .max(MAX_POISHA)
      .refine((n) => n !== 0),
    reason: z.enum(["restock", "adjustment", "write_off", "sale", "cancel"]),
    note: z.string().trim().min(1).max(1000),
    actorId: z.uuid().nullable(),
    actorKind: z.enum(["admin", "customer", "guest"]),
    orderId: z.uuid().nullable(),
    guestSessionId: z.uuid().nullable(),
  })
  .superRefine((value, context) => {
    const orderReason = value.reason === "sale" || value.reason === "cancel";
    if (
      ((value.reason === "sale" || value.reason === "write_off") &&
        value.delta > 0) ||
      ((value.reason === "cancel" || value.reason === "restock") &&
        value.delta < 0) ||
      orderReason !== (value.orderId !== null) ||
      (value.actorKind === "guest" &&
        (value.actorId !== null || !value.guestSessionId || !value.orderId)) ||
      (value.actorKind !== "guest" &&
        (!value.actorId || value.guestSessionId !== null)) ||
      (value.actorKind === "customer" && !orderReason) ||
      (value.actorKind === "admin" && value.reason === "sale")
    )
      context.addIssue({
        code: "custom",
        message: "Invalid stock provenance.",
      });
  });

/** All stock writers use this routine inside the caller's atomic transaction. */
export async function postInventoryMovement(
  transaction: Prisma.TransactionClient,
  input: z.infer<typeof movementSchema>,
) {
  const data = movementSchema.parse(input);
  const existing = await transaction.inventoryMovement.findUnique({
    where: { submissionKey: data.submissionKey },
  });
  if (existing) {
    if (
      Object.entries(data).some(
        ([key, value]) => existing[key as keyof typeof data] !== value,
      )
    )
      throw new CatalogError(
        "This submission identifier belongs to a different stock change. Reload the form.",
      );
    return { id: existing.id, duplicate: true };
  }
  const changed = await transaction.variant.updateMany({
    where: {
      id: data.variantId,
      stock:
        data.delta < 0
          ? { gte: -data.delta }
          : { lte: MAX_POISHA - data.delta },
    },
    data: { stock: { increment: data.delta } },
  });
  if (changed.count !== 1)
    throw new CatalogError(
      "This stock change cannot be posted. Check the current quantity and variant.",
    );
  const movement = await transaction.inventoryMovement.create({ data });
  return { id: movement.id, duplicate: false };
}
