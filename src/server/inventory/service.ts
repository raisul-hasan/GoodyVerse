import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import { parseCatalogInput } from "../catalog/schemas";
import { inventoryInputSchema } from "./schemas";
import { postInventoryMovement } from "./transactions";

export async function adjustInventory(
  sessionId: string,
  input: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const parsed = parseCatalogInput(inventoryInputSchema, input);
  const execute = () =>
    database.$transaction(async (transaction) => {
      const actor = await assertTransactionAdmin(
        transaction,
        sessionId,
        "inventory.adjust",
      );
      const movement = await postInventoryMovement(transaction, {
        ...parsed,
        actorId: actor.user.id,
        actorKind: "admin",
        orderId: null,
        guestSessionId: null,
      });
      if (movement.duplicate) return movement;
      const variant = await transaction.variant.findUniqueOrThrow({
        where: { id: parsed.variantId },
        select: { stock: true },
      });
      await appendAudit(transaction, {
        actorId: actor.user.id,
        action: "inventory.adjust",
        entity: "variant",
        entityId: parsed.variantId,
        after: {
          movementId: movement.id,
          delta: parsed.delta,
          stock: variant.stock,
        },
      });
      return { id: movement.id, duplicate: false };
    });
  try {
    return await execute();
  } catch (error) {
    // A concurrent retry may win the same unique submission key. Its losing transaction rolled back.
    if (error instanceof Error && "code" in error && error.code === "P2002")
      return execute();
    throw error;
  }
}

export async function listInventory(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "inventory.read");
    return transaction.variant.findMany({
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: {
        id: true,
        sku: true,
        stock: true,
        isActive: true,
        productId: true,
        product: { select: { title: true } },
        movements: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            delta: true,
            reason: true,
            note: true,
            createdAt: true,
          },
        },
      },
    });
  });
}
