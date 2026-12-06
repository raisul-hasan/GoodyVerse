import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import {
  CommerceError,
  parseCommerce,
  commerceTransaction,
  recordCommerceAudit,
} from "../commerce/policy";
import { assertTransactionAdmin } from "../auth/admin-session";
import { codSettlementSchema } from "./schemas";
import { orderDigest } from "../checkout/cookies";
import { queueOrderNotification } from "../notifications/outbox";
export async function collectCod(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(codSettlementSchema, raw),
    digest = orderDigest("request", JSON.stringify(input));
  return commerceTransaction(database, async (tx) => {
    const admin = await assertTransactionAdmin(
      tx,
      sessionId,
      "orders.collect-cod",
    );
    const existing = await tx.orderEvent.findUnique({
      where: { requestId: input.requestId },
    });
    if (existing) {
      if (
        existing.kind !== "cash_collected" ||
        existing.orderId !== input.id ||
        existing.actorKind !== "admin" ||
        existing.actorId !== admin.user.id ||
        existing.requestDigest !== digest
      )
        throw new CommerceError(
          "This request belongs to a different cash collection.",
          409,
        );
      return { id: input.id, duplicate: true };
    }
    const order = await tx.order.findUnique({
      where: { id: input.id },
      include: { payment: true },
    });
    if (!order) throw new CommerceError("Order not found.", 404);
    if (order.version !== input.version)
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    if (
      order.status !== "delivered" ||
      order.paymentStatus !== "unpaid" ||
      !order.payment ||
      order.payment.status !== "unpaid"
    )
      throw new CommerceError(
        "COD cash can be recorded only once after delivery.",
        409,
      );
    if (
      input.amountPoisha !== order.totalPoisha ||
      order.payment.amountPoisha !== order.totalPoisha
    )
      throw new CommerceError(
        "The recorded cash amount must match the order total.",
      );
    const reference = await tx.payment.findUnique({
      where: { settlementReference: input.reference },
      select: { id: true },
    });
    if (reference)
      throw new CommerceError(
        "This collection reference has already been used.",
        409,
      );
    // The database guard requires delivered order -> payment settlement -> order payment state.
    const payment = await tx.payment.updateMany({
      where: {
        id: order.payment.id,
        version: order.payment.version,
        status: "unpaid",
      },
      data: {
        status: "cash_collected",
        version: { increment: 1 },
        settlementRequestId: input.requestId,
        settlementReference: input.reference,
        settledAt: new Date(),
        settledById: admin.user.id,
      },
    });
    if (payment.count !== 1)
      throw new CommerceError("This payment changed. Reload the order.", 409);
    const changed = await tx.order.updateMany({
      where: {
        id: order.id,
        version: input.version,
        status: "delivered",
        paymentStatus: "unpaid",
      },
      data: { version: { increment: 1 }, paymentStatus: "cash_collected" },
    });
    if (changed.count !== 1)
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    const event = await tx.orderEvent.create({
      data: {
        orderId: order.id,
        key: `${order.id}:cash_collected`,
        kind: "cash_collected",
        actorKind: "admin",
        actorId: admin.user.id,
        requestId: input.requestId,
        requestDigest: digest,
        data: { version: order.version + 1 },
      },
    });
    await queueOrderNotification(tx, {
      orderId: order.id,
      eventId: event.id,
      template: "cod_collected",
    });
    await recordCommerceAudit(
      tx,
      admin.user.id,
      "orders.collect-cod",
      "payment",
      order.payment.id,
      order.payment.version + 1,
    );
    return { id: order.id, duplicate: false };
  });
}
