import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase, type DatabaseClient } from "../db/client";
import {
  CommerceError,
  commerceTransaction,
  parseCommerce,
  recordCommerceAudit,
} from "../commerce/policy";
import { orderTransitionSchema, canTransitionOrder } from "./schemas";
import { orderOwnerWhere, type OrderAuthority } from "./access";
import { assertTransactionAdmin } from "../auth/admin-session";
import type { AdminAction } from "../auth/permissions";
import { orderDigest } from "../checkout/cookies";
import { postInventoryMovement } from "../inventory/transactions";
import { queueOrderNotification } from "../notifications/outbox";
type Authority = { kind: "admin"; sessionId: string } | OrderAuthority;
const actions = {
  confirmed: "orders.confirm",
  packed: "orders.pack",
  shipped: "orders.ship",
  delivered: "orders.deliver",
  cancelled: "orders.cancel",
} as const satisfies Partial<Record<string, AdminAction>>;
export async function transitionOrder(
  authority: Authority,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderTransitionSchema, raw),
    digest = orderDigest("request", JSON.stringify(input));
  if (input.status === "pending")
    throw new CommerceError("Choose an allowed next order status.");
  const action = actions[input.status];
  if (
    authority.kind !== "admin" &&
    (input.status !== "cancelled" ||
      input.phoneConfirmed ||
      input.carrier ||
      input.trackingReference)
  )
    throw new CommerceError("This order action is unavailable.", 403);
  return commerceTransaction(database, async (tx) => {
    const admin =
      authority.kind === "admin"
        ? await assertTransactionAdmin(tx, authority.sessionId, action)
        : null;
    const where =
      authority.kind === "admin" ? {} : await orderOwnerWhere(tx, authority);
    const row = await tx.order.findFirst({
      where: { id: input.id, ...where },
      include: { items: { orderBy: { variantId: "asc" } } },
    });
    if (!row)
      throw new CommerceError(
        "This order is unavailable in your current session.",
        404,
      );
    const actor = admin
      ? {
          actorKind: "admin" as const,
          actorId: admin.user.id,
          guestSessionId: null,
        }
      : authority.kind === "customer"
        ? {
            actorKind: "customer" as const,
            actorId: authority.owner.userId,
            guestSessionId: null,
          }
        : authority.kind === "guest"
          ? {
              actorKind: "guest" as const,
              actorId: null,
              guestSessionId: authority.sessionId,
            }
          : null;
    if (!actor)
      throw new CommerceError("This order action is unavailable.", 403);
    const existing = await tx.orderEvent.findUnique({
      where: { requestId: input.requestId },
    });
    if (existing) {
      if (
        existing.orderId !== row.id ||
        existing.requestDigest !== digest ||
        existing.actorKind !== actor.actorKind ||
        existing.actorId !== actor.actorId ||
        existing.guestSessionId !== actor.guestSessionId
      )
        throw new CommerceError(
          "This request belongs to a different order action.",
          409,
        );
      return { id: row.id, duplicate: true };
    }
    if (row.version !== input.version)
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    if (!canTransitionOrder(row.status, input.status, actor.actorKind))
      throw new CommerceError("This order cannot move to that status.", 409);
    if (
      input.status === "confirmed" &&
      row.requiresPhoneConfirmation &&
      !input.phoneConfirmed
    )
      throw new CommerceError(
        "Record the completed human phone confirmation before confirming this order.",
      );
    if (
      (input.status !== "confirmed" && input.phoneConfirmed) ||
      (input.status !== "shipped" && (input.carrier || input.trackingReference))
    )
      throw new CommerceError(
        "These details do not apply to this order action.",
      );
    if (
      input.status === "shipped" &&
      (!input.carrier || !input.trackingReference)
    )
      throw new CommerceError(
        "Enter the actual carrier and tracking reference before shipping.",
      );
    const changed = await tx.order.updateMany({
      where: { id: row.id, version: input.version, status: row.status },
      data: {
        status: input.status,
        version: { increment: 1 },
        ...(input.status === "confirmed" && input.phoneConfirmed
          ? { phoneConfirmedAt: new Date() }
          : {}),
        ...(input.status === "shipped"
          ? {
              carrier: input.carrier,
              trackingReference: input.trackingReference,
            }
          : {}),
      },
    });
    if (changed.count !== 1)
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    if (input.status === "cancelled")
      for (const item of row.items)
        await postInventoryMovement(tx, {
          ...actor,
          orderId: row.id,
          variantId: item.variantId,
          delta: item.quantity,
          reason: "cancel",
          note: "Stock returned by order cancellation.",
          submissionKey: randomUUID(),
        });
    const event = await tx.orderEvent.create({
      data: {
        ...actor,
        orderId: row.id,
        key: `${row.id}:${input.status}`,
        kind: input.status,
        requestId: input.requestId,
        requestDigest: digest,
        data: { version: row.version + 1 },
      },
    });
    await queueOrderNotification(tx, {
      orderId: row.id,
      eventId: event.id,
      template:
        input.status === "confirmed"
          ? "order_confirmed"
          : input.status === "packed"
            ? "order_packed"
            : input.status === "shipped"
              ? "order_shipped"
              : input.status === "delivered"
                ? "order_delivered"
                : "order_cancelled",
    });
    if (admin)
      await recordCommerceAudit(
        tx,
        admin.user.id,
        action,
        "order",
        row.id,
        row.version + 1,
      );
    return { id: row.id, duplicate: false };
  });
}
