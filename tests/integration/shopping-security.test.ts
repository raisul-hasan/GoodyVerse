import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { database, migrationConnection } from "./setup";
import {
  shoppingProductFixture,
  shoppingApiFixture,
} from "../helpers/shopping";
import { shoppingReplySchema } from "../../src/server/shopping/schemas";
import {
  readGuestToken,
  tokenHash,
  newShoppingToken,
} from "../../src/server/shopping/cookies";
const payload = async (response: Response) =>
  shoppingReplySchema.parse(await response.json());
describe("shopping capability and database security", () => {
  it("rejects nullable owner-shape mismatches independently of application guards", async () => {
    const user = await database.user.create({
      data: {
        name: "Owner constraint fixture",
        email: `${randomUUID()}@test.invalid`,
      },
    });
    await expect(
      database.cart.create({
        data: { userId: user.id, expiresAt: new Date(Date.now() + 10000) },
      }),
    ).rejects.toThrow();
    await expect(
      database.wishlist.create({
        data: { userId: user.id, expiresAt: new Date(Date.now() + 10000) },
      }),
    ).rejects.toThrow();
    await expect(
      database.cart.create({
        data: { guestTokenHash: tokenHash("guest", newShoppingToken()) },
      }),
    ).rejects.toThrow();
    await expect(
      database.wishlist.create({
        data: {
          guestTokenHash: "invalid",
          expiresAt: new Date(Date.now() + 10000),
        },
      }),
    ).rejects.toThrow();
    expect(await database.cart.count({ where: { userId: user.id } })).toBe(0);
    const guards = await migrationConnection.query<{ count: string }>(
      "SELECT count(*)::text AS count FROM pg_constraint WHERE connamespace='goody_verse'::regnamespace AND conname IN ('cart_owner_complete','wishlist_owner_complete') AND convalidated",
    );
    expect(guards.rows[0]?.count).toBe("2");
  });
  it("shares only published records without owner data, then expires/replaces/revokes authority", async () => {
    const p = await shoppingProductFixture(database);
    const owner = shoppingApiFixture(database);
    const reader = shoppingApiFixture(database);
    let state = (
      await payload(
        await owner.request("favorite-save", {
          expectedVersion: 0,
          productId: p.id,
        }),
      )
    ).state!;
    const made = await payload(
      await owner.request("share-create", {
        expectedVersion: state.wishlistVersion,
      }),
    );
    const token = new URL(made.shareLink!).hash.slice(1);
    const read = await payload(await reader.request("shared-read", { token }));
    expect(read.shared?.length).toBe(1);
    expect(Object.keys(read)).toEqual(["ok", "shared"]);
    expect(JSON.stringify(read).includes(p.actor.email!)).toBe(false);
    const row = await database.wishlist.findFirstOrThrow({
      where: { shareTokenHash: tokenHash("share", token) },
    });
    expect(row.shareTokenHash?.includes(token)).toBe(false);
    state = made.state!;
    const replaced = await payload(
      await owner.request("share-create", {
        expectedVersion: state.wishlistVersion,
      }),
    );
    expect((await reader.request("shared-read", { token })).status).toBe(404);
    const nextToken = new URL(replaced.shareLink!).hash.slice(1);
    await owner.request("share-revoke", {
      expectedVersion: replaced.state!.wishlistVersion,
    });
    expect(
      (await reader.request("shared-read", { token: nextToken })).status,
    ).toBe(404);
    const current = (await payload(await owner.request("state"))).state!;
    const expired = await payload(
      await owner.request("share-create", {
        expectedVersion: current.wishlistVersion,
      }),
    );
    await database.wishlist.update({
      where: { id: row.id },
      data: { shareExpiresAt: new Date(Date.now() - 1000) },
    });
    expect(
      (
        await reader.request("shared-read", {
          token: new URL(expired.shareLink!).hash.slice(1),
        })
      ).status,
    ).toBe(404);
  });
  it("retains expired guest rows without accepting their authority", async () => {
    const p = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    await f.request("favorite-save", { expectedVersion: 0, productId: p.id });
    const token = readGuestToken(new Headers({ cookie: f.cookie }))!;
    await database.cart.updateMany({
      where: { guestTokenHash: tokenHash("guest", token) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(
      (await payload(await f.request("state"))).state?.favorites.length,
    ).toBe(0);
    expect(
      await database.wishlistItem.count({
        where: { wishlist: { guestTokenHash: tokenHash("guest", token) } },
      }),
    ).toBe(1);
  });
  it("rejects forged money/owners, origin spoofing, nested actions and shared-read abuse", async () => {
    const f = shoppingApiFixture(database);
    expect(
      (
        await f.request("add", {
          requestId: randomUUID(),
          expectedVersion: 0,
          variantId: randomUUID(),
          pricePoisha: 1,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await f.request("favorite-save", {
          expectedVersion: 0,
          productId: randomUUID(),
          userId: randomUUID(),
        })
      ).status,
    ).toBe(400);
    expect(
      (await f.request("add", {}, "https://untrusted.invalid")).status,
    ).toBe(403);
    expect(
      (
        await f.request("state", {}, undefined, {
          "x-goody-verse-client-proof": "forged",
        })
      ).status,
    ).toBe(403);
    expect((await f.request("add/extra", {})).status).toBe(404);
    const raw = newShoppingToken();
    for (let i = 0; i < 60; i++)
      expect((await f.request("shared-read", { token: raw })).status).toBe(404);
    const limited = await f.request("shared-read", { token: raw });
    expect(limited.status).toBe(429);
    expect(limited.headers.has("Retry-After")).toBe(true);
  });
  it("enforces RLS/grants, exactly-one ownership, quantity/option constraints and immutable receipts", async () => {
    const p = await shoppingProductFixture(database);
    const other = await shoppingProductFixture(database);
    const f = shoppingApiFixture(database);
    await f.request("add", {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: p.draft.variants[0].id,
    });
    const token = readGuestToken(new Headers({ cookie: f.cookie }))!;
    const cart = await database.cart.findUniqueOrThrow({
      where: { guestTokenHash: tokenHash("guest", token) },
    });
    const wishlist = await database.wishlist.findUniqueOrThrow({
      where: { guestTokenHash: tokenHash("guest", token) },
    });
    await expect(database.cart.create({ data: {} })).rejects.toThrow();
    await expect(
      database.cart.delete({ where: { id: cart.id } }),
    ).rejects.toThrow();
    await expect(
      database.cartItem.updateMany({
        where: { cartId: cart.id },
        data: { quantity: 11 },
      }),
    ).rejects.toThrow();
    await expect(
      database.wishlistItem.create({
        data: {
          wishlistId: wishlist.id,
          productId: p.id,
          variantId: other.draft.variants[0].id,
        },
      }),
    ).rejects.toThrow();
    const receipt = await database.cartOperation.findFirstOrThrow({
      where: { cartId: cart.id },
    });
    await expect(
      database.cartOperation.update({
        where: { id: receipt.id },
        data: { action: "remove" },
      }),
    ).rejects.toThrow();
    await expect(
      migrationConnection.query(
        "UPDATE goody_verse.cart_operations SET action='remove' WHERE id=$1",
        [receipt.id],
      ),
    ).rejects.toThrow();
    const metadata = await migrationConnection.query<{
      rls: boolean;
      public_access: boolean;
    }>(
      "SELECT c.relrowsecurity AS rls,EXISTS(SELECT 1 FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a WHERE a.grantee=0) AS public_access FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relname=ANY($1::text[])",
      [
        [
          "carts",
          "cart_items",
          "wishlists",
          "wishlist_items",
          "cart_operations",
        ],
      ],
    );
    expect(metadata.rows.length).toBe(5);
    expect(metadata.rows.every((row) => row.rls && !row.public_access)).toBe(
      true,
    );
  });
});
