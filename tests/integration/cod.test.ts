import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { database } from "./setup";
import { commerceCheckoutFixture } from "../helpers/commerce";
import { createCodOrder, quoteCheckout } from "../../src/server/orders/create";
import { transitionOrder } from "../../src/server/orders/transition";
import { collectCod } from "../../src/server/payments/cod";
describe("recorded COD cash collection", () => {
  it("requires actual delivery and exact amount, records once and rejects altered replay or revoked authority", async () => {
    const f = await commerceCheckoutFixture(database),
      quote = await quoteCheckout(database, f.owner, f.input, f.pepper),
      created = await createCodOrder(
        database,
        f.owner,
        {
          ...f.input,
          requestId: randomUUID(),
          quoteDigest: quote.quoteDigest,
          quoteIssuedAt: quote.quoteIssuedAt,
        },
        f.pepper,
        null,
      );
    const input = {
      id: created.orderId,
      version: 0,
      requestId: randomUUID(),
      amountPoisha: quote.totals.totalPoisha,
      reference: "TECH-COD-" + randomUUID(),
    };
    await expect(
      collectCod(f.product.session.id, input, database),
    ).rejects.toThrow("after delivery");
    const admin = { kind: "admin" as const, sessionId: f.product.session.id };
    for (const [version, status] of [
      "confirmed",
      "packed",
      "shipped",
      "delivered",
    ].entries())
      await transitionOrder(
        admin,
        {
          id: created.orderId,
          version,
          status,
          requestId: randomUUID(),
          ...(status === "confirmed" ? { phoneConfirmed: true } : {}),
          ...(status === "shipped"
            ? {
                carrier: "Technical carrier",
                trackingReference: "TECH-" + randomUUID(),
              }
            : {}),
        },
        database,
      );
    const settlement = { ...input, version: 4 };
    await expect(
      collectCod(
        f.product.session.id,
        { ...settlement, amountPoisha: settlement.amountPoisha - 1 },
        database,
      ),
    ).rejects.toThrow("must match");
    expect(
      (
        await database.order.findUniqueOrThrow({
          where: { id: created.orderId },
        })
      ).paymentStatus,
    ).toBe("unpaid");
    expect(
      (await collectCod(f.product.session.id, settlement, database)).duplicate,
    ).toBe(false);
    expect(
      (await collectCod(f.product.session.id, settlement, database)).duplicate,
    ).toBe(true);
    const order = await database.order.findUniqueOrThrow({
      where: { id: created.orderId },
      include: { payment: true },
    });
    expect(order).toMatchObject({
      status: "delivered",
      paymentStatus: "cash_collected",
      version: 5,
    });
    expect(order.payment).toMatchObject({
      status: "cash_collected",
      version: 1,
      amountPoisha: quote.totals.totalPoisha,
    });
    expect(
      await database.orderEvent.count({
        where: { orderId: created.orderId, kind: "cash_collected" },
      }),
    ).toBe(1);
    expect(
      await database.auditLog.count({
        where: { entityId: order.payment!.id, action: "orders.collect-cod" },
      }),
    ).toBe(1);
    await expect(
      collectCod(
        f.product.session.id,
        { ...settlement, reference: "Changed" },
        database,
      ),
    ).rejects.toThrow("different cash collection");
    await database.user.update({
      where: { id: f.product.actor.id },
      data: { role: "staff" },
    });
    await expect(
      collectCod(f.product.session.id, settlement, database),
    ).rejects.toThrow();
  });
});
