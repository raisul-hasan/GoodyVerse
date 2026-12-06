import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { database } from "./setup";
import { commerceCheckoutFixture } from "../helpers/commerce";
import { quoteCheckout, createCodOrder } from "../../src/server/orders/create";
import { transitionOrder } from "../../src/server/orders/transition";
import { resolveOrderAuthority } from "../../src/server/orders/access";
import { orderCookie } from "../../src/server/checkout/cookies";
import { readOrder } from "../../src/server/orders/read";
async function placed() {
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
  const authority = await resolveOrderAuthority(
    new Headers({ cookie: orderCookie(created.guest!.token).split(";")[0] }),
    database,
  );
  return { ...f, ...created, authority };
}
describe("order state and stock reversal", () => {
  it("cancels an eligible guest order once and restores its exact ledger quantity", async () => {
    const f = await placed(),
      input = {
        id: f.orderId,
        version: 0,
        requestId: randomUUID(),
        status: "cancelled" as const,
      };
    const before = (
      await database.variant.findUniqueOrThrow({
        where: { id: f.product.draft.variants[0].id },
      })
    ).stock;
    expect(
      (await transitionOrder(f.authority, input, database)).duplicate,
    ).toBe(false);
    expect(
      (await transitionOrder(f.authority, input, database)).duplicate,
    ).toBe(true);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: f.product.draft.variants[0].id },
        })
      ).stock,
    ).toBe(before + 1);
    expect(
      await database.inventoryMovement.count({
        where: { orderId: f.orderId, reason: "cancel" },
      }),
    ).toBe(1);
    const after = await readOrder(f.authority, { id: f.orderId }, database);
    expect(after.status).toBe("cancelled");
    expect(after.events.map((e) => e.kind)).toEqual(["created", "cancelled"]);
    expect(
      await database.notificationQueue.count({ where: { orderId: f.orderId } }),
    ).toBe(2);
    await expect(
      transitionOrder(
        f.authority,
        { ...input, requestId: randomUUID(), version: 1 },
        database,
      ),
    ).rejects.toThrow("cannot move");
  });
  it("enforces human confirmation, sequential fulfilment, stale versions and manual shipping facts", async () => {
    const f = await placed(),
      admin = { kind: "admin" as const, sessionId: f.product.session.id };
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 0,
          requestId: randomUUID(),
          status: "packed",
        },
        database,
      ),
    ).rejects.toThrow("cannot move");
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 0,
          requestId: randomUUID(),
          status: "confirmed",
        },
        database,
      ),
    ).rejects.toThrow("human phone confirmation");
    await transitionOrder(
      admin,
      {
        id: f.orderId,
        version: 0,
        requestId: randomUUID(),
        status: "confirmed",
        phoneConfirmed: true,
      },
      database,
    );
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 0,
          requestId: randomUUID(),
          status: "packed",
        },
        database,
      ),
    ).rejects.toThrow("changed");
    await transitionOrder(
      admin,
      { id: f.orderId, version: 1, requestId: randomUUID(), status: "packed" },
      database,
    );
    await expect(
      transitionOrder(
        f.authority,
        {
          id: f.orderId,
          version: 2,
          requestId: randomUUID(),
          status: "cancelled",
        },
        database,
      ),
    ).rejects.toThrow("cannot move");
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 2,
          requestId: randomUUID(),
          status: "shipped",
        },
        database,
      ),
    ).rejects.toThrow("carrier");
    await transitionOrder(
      admin,
      {
        id: f.orderId,
        version: 2,
        requestId: randomUUID(),
        status: "shipped",
        carrier: "Technical carrier",
        trackingReference: "TECH-" + randomUUID(),
      },
      database,
    );
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 3,
          requestId: randomUUID(),
          status: "cancelled",
        },
        database,
      ),
    ).rejects.toThrow("cannot move");
    await transitionOrder(
      admin,
      {
        id: f.orderId,
        version: 3,
        requestId: randomUUID(),
        status: "delivered",
      },
      database,
    );
    const order = await readOrder(f.authority, { id: f.orderId }, database);
    expect(order.status).toBe("delivered");
    expect(order.phoneConfirmed).toBe(true);
    expect(order.paymentStatus).toBe("unpaid");
    expect(order.events.map((e) => e.kind)).toEqual([
      "created",
      "confirmed",
      "packed",
      "shipped",
      "delivered",
    ]);
    expect(
      await database.auditLog.count({
        where: { entityId: f.orderId, action: { startsWith: "orders." } },
      }),
    ).toBe(4);
  });
  it("allows only one concurrent cancellation and denies staff or revoked administrators", async () => {
    const f = await placed(),
      admin = { kind: "admin" as const, sessionId: f.product.session.id };
    await database.user.update({
      where: { id: f.product.actor.id },
      data: { role: "staff" },
    });
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 0,
          requestId: randomUUID(),
          status: "cancelled",
        },
        database,
      ),
    ).rejects.toThrow();
    expect(
      (await database.order.findUniqueOrThrow({ where: { id: f.orderId } }))
        .version,
    ).toBe(0);
    await database.user.update({
      where: { id: f.product.actor.id },
      data: { role: "admin" },
    });
    const outcomes = await Promise.allSettled(
      [f.authority, admin].map((actor) =>
        transitionOrder(
          actor,
          {
            id: f.orderId,
            version: 0,
            requestId: randomUUID(),
            status: "cancelled",
          },
          database,
        ),
      ),
    );
    expect(
      outcomes.filter((value) => value.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      outcomes.filter((value) => value.status === "rejected"),
    ).toHaveLength(1);
    expect(
      await database.inventoryMovement.count({
        where: { orderId: f.orderId, reason: "cancel" },
      }),
    ).toBe(1);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: f.product.draft.variants[0].id },
        })
      ).stock,
    ).toBe(10);
    await database.user.update({
      where: { id: f.product.actor.id },
      data: { securityVersion: { increment: 1 } },
    });
    await expect(
      transitionOrder(
        admin,
        {
          id: f.orderId,
          version: 1,
          requestId: randomUUID(),
          status: "confirmed",
        },
        database,
      ),
    ).rejects.toThrow();
  });
});
