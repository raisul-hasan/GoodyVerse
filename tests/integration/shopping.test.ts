import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { database } from "./setup";
import {
  shoppingProductFixture,
  shoppingApiFixture,
  shoppingCustomerFixture,
} from "../helpers/shopping";
import { shoppingReplySchema } from "../../src/server/shopping/schemas";
import { readGuestToken, tokenHash } from "../../src/server/shopping/cookies";
import { mergeGuestShopping } from "../../src/server/shopping/merge";
import { shoppingView, mutateCart } from "../../src/server/shopping/cart";
import { saveProductDraft } from "../../src/server/catalog/admin";
import {
  publishProduct,
  archiveProduct,
} from "../../src/server/catalog/publication";
const payload = async (response: Response) =>
  shoppingReplySchema.parse(await response.json());
describe("persistent shopping transactions", () => {
  it("adds only published server prices, replays receipts and preserves inventory", async () => {
    const p = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    const variantId = p.draft.variants[0].id;
    const input = {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId,
      quantity: 2,
    };
    const response = await f.request("add", input);
    expect(response.status).toBe(200);
    const a = await payload(response);
    expect(a.state?.units).toBe(2);
    expect(a.state?.subtotalPoisha).toBe(47998);
    expect((await payload(await f.request("add", input))).state?.units).toBe(2);
    expect((await f.request("add", { ...input, quantity: 3 })).status).toBe(
      409,
    );
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variantId } }))
        .stock,
    ).toBe(20);
    expect(
      await database.inventoryMovement.count({ where: { variantId } }),
    ).toBe(1);
    const token = readGuestToken(new Headers({ cookie: f.cookie }))!;
    const cart = await database.cart.findUniqueOrThrow({
      where: { guestTokenHash: tokenHash("guest", token) },
    });
    expect(cart.guestTokenHash?.includes(token)).toBe(false);
    expect(
      await database.cartOperation.count({ where: { cartId: cart.id } }),
    ).toBe(1);
  });
  it("keeps draft prices private, warns on published changes and hides archived metadata", async () => {
    const p = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    const variantId = p.draft.variants[0].id;
    await f.request("add", {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId,
    });
    const edit = {
      ...p.input,
      version: p.version,
      variants: [
        {
          ...p.input.variants[0],
          id: variantId,
          price: "250",
          compareAtPrice: "300",
        },
      ],
    };
    const saved = await saveProductDraft(p.session.id, edit, database);
    expect(
      (await payload(await f.request("state"))).state?.subtotalPoisha,
    ).toBe(23999);
    const published = await publishProduct(p.session.id, saved, database);
    const changed = (await payload(await f.request("state"))).state!;
    expect(changed.subtotalPoisha).toBe(25000);
    expect(changed.cart[0].priceChanged).toBe(true);
    await f.request("update", {
      requestId: randomUUID(),
      expectedVersion: changed.cartVersion,
      items: [{ variantId, quantity: 1 }],
    });
    expect(
      (await payload(await f.request("state"))).state?.cart[0].priceChanged,
    ).toBe(false);
    await archiveProduct(
      p.session.id,
      { id: published.id, version: published.version },
      database,
    );
    const hidden = (await payload(await f.request("state"))).state!;
    expect(hidden.cart[0].product).toBeNull();
    expect(hidden.cart[0].unitPricePoisha).toBeNull();
    expect(hidden.cart[0].issue).toBe("unavailable");
    expect(hidden.subtotalPoisha).toBe(0);
    expect(hidden.units).toBe(1);
  });
  it("saves preferred options and reports ambiguous or unavailable bulk additions", async () => {
    const p = await shoppingProductFixture(database, { variants: 2 });
    const pre = await shoppingProductFixture(database, {
      availability: "pre_order",
    });
    const f = shoppingApiFixture(database);
    let state = (
      await payload(
        await f.request("favorite-save", {
          productId: p.id,
          expectedVersion: 0,
        }),
      )
    ).state!;
    state = (
      await payload(
        await f.request("favorite-save", {
          productId: pre.id,
          expectedVersion: state.wishlistVersion,
        }),
      )
    ).state!;
    const first = await payload(
      await f.request("add-favorites", {
        expectedVersion: state.cartVersion,
        requestId: randomUUID(),
      }),
    );
    expect(first.result).toEqual({ added: 0, needsOption: 1, skipped: 1 });
    state = (
      await payload(
        await f.request("favorite-save", {
          productId: p.id,
          variantId: p.draft.variants[1].id,
          expectedVersion: first.state!.wishlistVersion,
        }),
      )
    ).state!;
    const input = {
      expectedVersion: state.cartVersion,
      requestId: randomUUID(),
    };
    const added = await payload(await f.request("add-favorites", input));
    expect(added.result).toEqual({ added: 1, needsOption: 0, skipped: 1 });
    expect(added.state?.favorites.length).toBe(2);
    expect(added.state?.cart[0].variantId).toBe(p.draft.variants[1].id);
    expect(
      (await payload(await f.request("add-favorites", input))).state?.units,
    ).toBe(1);
  });
  it("merges a guest exactly once, retains receipts across login and rejects the old capability", async () => {
    const p = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    const input = {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: p.draft.variants[0].id,
      quantity: 2,
    };
    await f.request("add", input);
    const token = readGuestToken(new Headers({ cookie: f.cookie }))!;
    const owner = await shoppingCustomerFixture(database);
    const attempts = await Promise.all([
      mergeGuestShopping(database, owner, token),
      mergeGuestShopping(database, owner, token),
    ]);
    expect(attempts.filter((result) => result === "merged").length).toBe(1);
    expect((await shoppingView(database, owner)).units).toBe(2);
    await mutateCart(database, owner, "add", input);
    expect((await shoppingView(database, owner)).units).toBe(2);
    expect(await mergeGuestShopping(database, owner, token)).toBe("none");
    expect((await payload(await f.request("state"))).state?.units).toBe(0);
    expect(
      await database.cart.count({
        where: {
          guestTokenHash: tokenHash("guest", token),
          consumedAt: { not: null },
          mergedIntoId: { not: null },
        },
      }),
    ).toBe(1);
  });
  it("keeps two guests and account owners isolated and rejects changed customer authority", async () => {
    const p = await shoppingProductFixture(database);
    const guest = shoppingApiFixture(database);
    await guest.request("add", {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: p.draft.variants[0].id,
    });
    expect(
      (await payload(await shoppingApiFixture(database).request("state"))).state
        ?.units,
    ).toBe(0);
    const owner = await shoppingCustomerFixture(database);
    const account = shoppingApiFixture(database, owner);
    expect((await payload(await account.request("state"))).state?.units).toBe(
      0,
    );
    await database.user.update({
      where: { id: owner.userId },
      data: { role: "staff" },
    });
    expect(
      (
        await account.request("favorite-save", {
          productId: p.id,
          expectedVersion: 0,
        })
      ).status,
    ).toBe(401);
    expect(
      await database.wishlist.count({ where: { userId: owner.userId } }),
    ).toBe(0);
  });
  it("serializes conflicting cart writes without losing an update or duplicating a retry", async () => {
    const p = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    const state = (
      await payload(
        await f.request("favorite-save", {
          expectedVersion: 0,
          productId: p.id,
        }),
      )
    ).state!;
    const input = {
      requestId: randomUUID(),
      expectedVersion: state.cartVersion,
      variantId: p.draft.variants[0].id,
    };
    const responses = await Promise.all([
      f.request("add", input),
      f.request("add", input),
    ]);
    expect(responses.some((response) => response.status === 200)).toBe(true);
    expect(
      responses.every((response) => [200, 409].includes(response.status)),
    ).toBe(true);
    expect((await payload(await f.request("add", input))).state?.units).toBe(1);
    const current = (await payload(await f.request("state"))).state!;
    const removed = await f.request("remove", {
      requestId: randomUUID(),
      expectedVersion: current.cartVersion,
      variantId: input.variantId,
    });
    expect((await payload(removed)).state?.units).toBe(0);
  });
});
