import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { database } from "./setup";
import { commerceCheckoutFixture } from "../helpers/commerce";
import { quoteCheckout, createCodOrder } from "../../src/server/orders/create";
import { resolveOrderAuthority } from "../../src/server/orders/access";
import { readOrder, lookupOrder } from "../../src/server/orders/read";
import { orderCookie } from "../../src/server/checkout/cookies";
import { customerCookieName } from "../../src/server/customer-auth/policy";
import {
  getCommerceEditor,
  saveCommercePolicy,
} from "../../src/server/commerce/settings";

describe("private order authority and immutable history", () => {
  it("requires the current independent guest capability; a reference and phone never authorize another session", async () => {
    const f = await commerceCheckoutFixture(database),
      quote = await quoteCheckout(database, f.owner, f.input, f.pepper);
    const created = await createCodOrder(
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
    const order = await readOrder(authority, { id: created.orderId }, database);
    expect(order.contact.phone).toBe(f.input.contact.phone);
    expect(
      (
        await lookupOrder(
          authority,
          { number: order.number, phone: f.input.contact.phone },
          f.pepper,
          database,
        )
      ).id,
    ).toBe(order.id);
    const none = await resolveOrderAuthority(new Headers(), database);
    expect(none.kind).toBe("none");
    await expect(
      readOrder(none, { id: created.orderId }, database),
    ).rejects.toThrow("unavailable");
    await expect(
      lookupOrder(
        none,
        { number: order.number, phone: f.input.contact.phone },
        f.pepper,
        database,
      ),
    ).rejects.toThrow("unavailable");
    await expect(
      readOrder(authority, { id: randomUUID() }, database),
    ).rejects.toThrow("unavailable");
    await expect(
      resolveOrderAuthority(
        new Headers({
          cookie: `${customerCookieName}=invalid; ${orderCookie(created.guest!.token).split(";")[0]}`,
        }),
        database,
        async () => null,
      ),
    ).rejects.toThrow("Sign in again");
    const prior = await database.guestOrderSession.findUniqueOrThrow({
      where: { id: created.guest!.session.id },
    });
    await database.guestOrderSession.update({
      where: { id: prior.id },
      data: { expiresAt: new Date(prior.createdAt.getTime() + 1) },
    });
    await expect(
      readOrder(authority, { id: created.orderId }, database),
    ).rejects.toThrow("unavailable");
  });
  it("rejects edits to ordered facts, item/event/receipt history and the configured first-number base", async () => {
    const f = await commerceCheckoutFixture(database),
      quote = await quoteCheckout(database, f.owner, f.input, f.pepper);
    const created = await createCodOrder(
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
    const order = await database.order.findUniqueOrThrow({
      where: { id: created.orderId },
      include: { items: true, events: true, receipt: true },
    });
    await expect(
      database.order.update({
        where: { id: order.id },
        data: { totalPoisha: order.totalPoisha + 1, version: { increment: 1 } },
      }),
    ).rejects.toThrow();
    await expect(
      database.order.update({
        where: { id: order.id },
        data: {
          contactSnapshot: { name: "Changed" },
          version: { increment: 1 },
        },
      }),
    ).rejects.toThrow();
    await expect(
      database.orderItem.update({
        where: { id: order.items[0].id },
        data: { title: "Changed" },
      }),
    ).rejects.toThrow();
    await expect(
      database.orderEvent.update({
        where: { id: order.events[0].id },
        data: { data: { changed: true } },
      }),
    ).rejects.toThrow();
    await expect(
      database.checkoutReceipt.update({
        where: { id: order.receipt!.id },
        data: { inputDigest: "0".repeat(64) },
      }),
    ).rejects.toThrow();
    const editor = await getCommerceEditor(f.product.session.id, database);
    await expect(
      saveCommercePolicy(
        f.product.session.id,
        {
          version: editor.version,
          data: { ...editor.data, firstOrderNumber: 1001 },
        },
        database,
      ),
    ).rejects.toThrow("starting order number is locked");
    expect(
      (await database.order.findUniqueOrThrow({ where: { id: order.id } }))
        .version,
    ).toBe(0);
    expect(
      await database.notificationQueue.count({
        where: { orderId: order.id, status: "pending" },
      }),
    ).toBe(1);
  });
});
