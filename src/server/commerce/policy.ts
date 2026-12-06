import "server-only";
import { z } from "zod";
import type { DatabaseClient, Prisma } from "../db/client";
import { adminActions, type AdminAction } from "../auth/permissions";
export class CommerceError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}
export function parseCommerce<T>(
  schema: z.ZodType<T>,
  input: unknown,
  message = "Check the form fields and try again.",
): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new CommerceError(message);
  return result.data;
}
/** Retry only rolled-back database conflicts; business/version failures remain visible. */
export async function commerceTransaction<T>(
  database: DatabaseClient,
  work: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await database.$transaction(work, {
        isolationLevel: "Serializable",
        timeout: 20000,
      });
    } catch (error) {
      const retry =
        error !== null &&
        typeof error === "object" &&
        "code" in error &&
        ["P2034", "P2002"].includes(String(error.code));
      if (!retry || attempt >= 2) throw error;
      await new Promise<void>((resolve) =>
        setTimeout(resolve, 10 * (attempt + 1)),
      );
    }
  }
}
const auditSchema = z.strictObject({
  actorId: z.uuid(),
  action: z.enum(adminActions),
  entity: z.enum(["commerce_policy", "delivery_zone", "order", "payment"]),
  entityId: z.uuid(),
  after: z.strictObject({ version: z.number().int().nonnegative() }),
});
/** Structural metadata only; no contacts, tokens, address or free-form input. */
export async function recordCommerceAudit(
  transaction: Prisma.TransactionClient,
  actorId: string,
  action: AdminAction,
  entity: z.infer<typeof auditSchema>["entity"],
  entityId: string,
  version: number,
) {
  const data = auditSchema.parse({
    actorId,
    action,
    entity,
    entityId,
    after: { version },
  });
  const actor = await transaction.user.findUnique({
    where: { id: actorId },
    select: { role: true, status: true },
  });
  if (actor?.role !== "admin" || actor.status !== "active")
    throw new CommerceError("Please sign in again.", 403);
  await transaction.auditLog.create({ data });
}
export const orderGuestCookieName = "__Host-goody-verse-order";
export const orderGuestSeconds = 30 * 24 * 60 * 60;
export const maxCustomerAddresses = 20;
