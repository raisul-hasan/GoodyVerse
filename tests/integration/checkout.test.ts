import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { database } from "./setup";
import {
  commerceCheckoutFixture,
  commercePolicyFixture,
} from "../helpers/commerce";
import { quoteCheckout, createCodOrder } from "../../src/server/orders/create";
import { shoppingView, mutateCart } from "../../src/server/shopping/cart";
import { tokenHash } from "../../src/server/shopping/cookies";
import { orderDigest } from "../../src/server/checkout/cookies";
import { shoppingCustomerFixture } from "../helpers/shopping";
import { saveProductDraft } from "../../src/server/catalog/admin";
import { publishProduct } from "../../src/server/catalog/publication";

describe("atomic COD placement", () => {
  it("persists the same final VAT calculation and applies high-value rules only above their configured threshold", async () => {
    const f = await commerceCheckoutFixture(database, {
      policy: {
        vatMode: "exclusive",
        vatRateBps: 500,
        deliveryVatMode: "inclusive",
        codHighValueRule: "decline",
        codHighValueThresholdPoisha: 31199,
      },
    });
    const quote = await quoteCheckout(database, f.owner, f.input, f.pepper);
    expect(quote.totals).toMatchObject({
      subtotalPoisha: 23999,
      deliveryPoisha: 6000,
      vatPoisha: 1486,
      addedVatPoisha: 1200,
      totalPoisha: 31199,
    });
    await commercePolicyFixture(database, f.product.session.id, {
      vatMode: "exclusive",
      vatRateBps: 500,
      deliveryVatMode: "inclusive",
      codHighValueRule: "decline",
      codHighValueThresholdPoisha: 31198,
    });
    await expect(
      quoteCheckout(database, f.owner, f.input, f.pepper),
    ).rejects.toThrow("unavailable for this order value");
    await commercePolicyFixture(database, f.product.session.id, {
      vatMode: "exclusive",
      vatRateBps: 500,
      deliveryVatMode: "inclusive",
      codHighValueRule: "decline",
      codHighValueThresholdPoisha: 31199,
    });
    const current = await quoteCheckout(database, f.owner, f.input, f.pepper),
      created = await createCodOrder(
        database,
        f.owner,
        {
          ...f.input,
          requestId: randomUUID(),
          quoteDigest: current.quoteDigest,
          quoteIssuedAt: current.quoteIssuedAt,
        },
        f.pepper,
        null,
      );
    const stored = await database.order.findUniqueOrThrow({
      where: { id: created.orderId },
      include: { items: true },
    });
    expect(stored).toMatchObject({
      vatPoisha: 1486,
      addedVatPoisha: 1200,
      totalPoisha: 31199,
    });
    expect(stored.items[0]).toMatchObject({
      vatPoisha: 1200,
      totalPoisha: 25199,
    });
  });
  it("commits integer snapshots, stock ledger, receipt, unpaid COD and unsent outbox together; replay preserves one order", async () => {
    const f = await commerceCheckoutFixture(database, { quantity: 2 });
    const quoted = await quoteCheckout(database, f.owner, f.input, f.pepper);
    expect(quoted.totals.totalPoisha).toBe(53998);
    const input = {
      ...f.input,
      requestId: randomUUID(),
      quoteDigest: quoted.quoteDigest,
      quoteIssuedAt: quoted.quoteIssuedAt,
    };
    const result = await createCodOrder(
      database,
      f.owner,
      input,
      f.pepper,
      null,
    );
    expect(result.duplicate).toBe(false);
    expect(result.guest).not.toBeNull();
    const stored = await database.order.findUniqueOrThrow({
      where: { id: result.orderId },
      include: {
        items: true,
        payment: true,
        events: true,
        notifications: true,
      },
    });
    expect(stored).toMatchObject({
      status: "pending",
      paymentStatus: "unpaid",
      requiresPhoneConfirmation: true,
      totalPoisha: 53998,
      subtotalPoisha: 47998,
      deliveryPoisha: 6000,
    });
    expect(stored.items[0]).toMatchObject({
      quantity: 2,
      sku: f.product.draft.variants[0].sku,
      unitPricePoisha: 23999,
      totalPoisha: 47998,
    });
    expect(stored.payment).toMatchObject({
      method: "cod",
      status: "unpaid",
      amountPoisha: 53998,
    });
    expect(stored.events.map((e) => e.kind)).toEqual(["created"]);
    expect(stored.notifications).toHaveLength(1);
    expect(stored.notifications[0]).toMatchObject({
      status: "pending",
      attempts: 0,
      nextAttemptAt: null,
    });
    const variantId = f.product.draft.variants[0].id;
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variantId } }))
        .stock,
    ).toBe(8);
    expect(
      (
        await database.inventoryMovement.aggregate({
          where: { variantId },
          _sum: { delta: true },
        })
      )._sum.delta,
    ).toBe(8);
    expect(
      await database.inventoryMovement.findFirst({
        where: { orderId: stored.id },
      }),
    ).toMatchObject({
      actorKind: "guest",
      actorId: null,
      guestSessionId: result.guest!.session.id,
      delta: -2,
      reason: "sale",
    });
    expect((await shoppingView(database, f.owner)).cart).toHaveLength(0);
    const replay = await createCodOrder(
      database,
      f.owner,
      input,
      f.pepper,
      result.guest!.token,
    );
    expect(replay.orderId).toBe(result.orderId);
    expect(replay.duplicate).toBe(true);
    expect(
      await database.checkoutReceipt.count({
        where: { requestId: input.requestId },
      }),
    ).toBe(1);
    expect(
      await database.inventoryMovement.count({
        where: { orderId: stored.id, reason: "sale" },
      }),
    ).toBe(1);
    expect(result.guest!.session.tokenDigest).toBe(
      orderDigest("capability", result.guest!.token),
    );
    const recovered = await createCodOrder(
      database,
      f.owner,
      input,
      f.pepper,
      null,
    );
    expect(recovered.guest!.token === result.guest!.token).toBe(false);
    expect(recovered.guest!.session.expiresAt).toEqual(
      result.guest!.session.expiresAt,
    );
    await expect(
      createCodOrder(
        database,
        f.owner,
        { ...input, contact: { ...input.contact, name: "Altered" } },
        f.pepper,
        null,
      ),
    ).rejects.toThrow("original checkout");
  });
  it("does not reserve anything for an expired, forged or changed-publication quote", async () => {
    const f = await commerceCheckoutFixture(database);
    const quoted = await quoteCheckout(database, f.owner, f.input, f.pepper);
    const input = {
      ...f.input,
      requestId: randomUUID(),
      quoteDigest: quoted.quoteDigest,
      quoteIssuedAt: quoted.quoteIssuedAt,
    };
    await expect(
      createCodOrder(
        database,
        f.owner,
        { ...input, quoteIssuedAt: Date.now() - 300001 },
        f.pepper,
        null,
      ),
    ).rejects.toThrow("expired");
    await expect(
      createCodOrder(
        database,
        f.owner,
        { ...input, quoteDigest: "0".repeat(64) },
        f.pepper,
        null,
      ),
    ).rejects.toThrow("changed");
    const saved = await saveProductDraft(
      f.product.session.id,
      {
        ...f.product.input,
        version: f.product.version,
        variants: [
          {
            ...f.product.input.variants[0],
            id: f.product.draft.variants[0].id,
            price: "240",
            compareAtPrice: "300",
          },
        ],
      },
      database,
    );
    await publishProduct(f.product.session.id, saved, database);
    await expect(
      createCodOrder(database, f.owner, input, f.pepper, null),
    ).rejects.toThrow("changed");
    expect((await shoppingView(database, f.owner)).units).toBe(1);
    expect(
      await database.checkoutReceipt.count({
        where: { requestId: input.requestId },
      }),
    ).toBe(0);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: f.product.draft.variants[0].id },
        })
      ).stock,
    ).toBe(10);
  });
  it("gives exactly one of two buyers the last copy", async () => {
    const f = await commerceCheckoutFixture(database, { stock: 1 });
    const token = randomUUID() + randomUUID(),
      owner = {
        kind: "guest" as const,
        token,
        hash: tokenHash("guest", token),
        fresh: false,
      };
    await mutateCart(database, owner, "add", {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: f.product.draft.variants[0].id,
    });
    const secondInput = {
      ...f.input,
      contact: {
        ...f.input.contact,
        phone: "018" + f.input.contact.phone.slice(3),
      },
    };
    const quotes = await Promise.all([
      quoteCheckout(database, f.owner, f.input, f.pepper),
      quoteCheckout(database, owner, secondInput, f.pepper),
    ]);
    const outcomes = await Promise.allSettled([
      createCodOrder(
        database,
        f.owner,
        {
          ...f.input,
          requestId: randomUUID(),
          quoteDigest: quotes[0].quoteDigest,
          quoteIssuedAt: quotes[0].quoteIssuedAt,
        },
        f.pepper,
        null,
      ),
      createCodOrder(
        database,
        owner,
        {
          ...secondInput,
          requestId: randomUUID(),
          quoteDigest: quotes[1].quoteDigest,
          quoteIssuedAt: quotes[1].quoteIssuedAt,
        },
        f.pepper,
        null,
      ),
    ]);
    expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: f.product.draft.variants[0].id },
        })
      ).stock,
    ).toBe(0);
    expect(
      await database.orderItem.count({
        where: { variantId: f.product.draft.variants[0].id },
      }),
    ).toBe(1);
  });
  it("serializes the configured open COD cap across simultaneous carts for the same phone", async () => {
    const f = await commerceCheckoutFixture(database, {
      policy: { codOpenOrderLimit: 1 },
    });
    const token = randomUUID(),
      owner = {
        kind: "guest" as const,
        token,
        hash: tokenHash("guest", token),
        fresh: false,
      };
    await mutateCart(database, owner, "add", {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: f.product.draft.variants[0].id,
    });
    const quotes = await Promise.all([
      quoteCheckout(database, f.owner, f.input, f.pepper),
      quoteCheckout(database, owner, f.input, f.pepper),
    ]);
    const outcomes = await Promise.allSettled(
      [f.owner, owner].map((actor, index) =>
        createCodOrder(
          database,
          actor,
          {
            ...f.input,
            requestId: randomUUID(),
            quoteDigest: quotes[index].quoteDigest,
            quoteIssuedAt: quotes[index].quoteIssuedAt,
          },
          f.pepper,
          null,
        ),
      ),
    );
    expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: f.product.draft.variants[0].id },
        })
      ).stock,
    ).toBe(9);
  });
  it("uses current verified customer ownership and rejects another owner's receipt and revoked session", async () => {
    const customer = await shoppingCustomerFixture(database),
      f = await commerceCheckoutFixture(database, { owner: customer });
    const quoted = await quoteCheckout(database, f.owner, f.input, f.pepper);
    const input = {
      ...f.input,
      requestId: randomUUID(),
      quoteDigest: quoted.quoteDigest,
      quoteIssuedAt: quoted.quoteIssuedAt,
    };
    const result = await createCodOrder(
      database,
      f.owner,
      input,
      f.pepper,
      null,
    );
    const order = await database.order.findUniqueOrThrow({
      where: { id: result.orderId },
    });
    expect(order.userId).toBe(customer.userId);
    expect(order.guestSessionId).toBeNull();
    expect(result.guest).toBeNull();
    const email = (
      await database.user.findUniqueOrThrow({ where: { id: customer.userId } })
    ).email;
    expect(order.contactSnapshot).toMatchObject({ email });
    const other = await shoppingCustomerFixture(database);
    await expect(
      createCodOrder(database, other, input, f.pepper, null),
    ).rejects.toThrow("original checkout");
    await database.user.update({
      where: { id: customer.userId },
      data: { securityVersion: { increment: 1 } },
    });
    await expect(
      createCodOrder(database, customer, input, f.pepper, null),
    ).rejects.toThrow("Sign in again");
  });
});
