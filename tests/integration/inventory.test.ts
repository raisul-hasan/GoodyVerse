import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createAssuredFixture, createFixture, database } from "./setup";
import { adjustInventory } from "../../src/server/inventory/service";

describe("database stock ledger constraints", () => {
  async function stocked(quantity: number) {
    const fixture = await createFixture();
    await database.$transaction(async (tx) => {
      await tx.variant.update({
        where: { id: fixture.variant.id },
        data: { stock: quantity },
      });
      await tx.inventoryMovement.create({
        data: {
          variantId: fixture.variant.id,
          actorId: fixture.actor.id,
          delta: quantity,
          reason: "restock",
          note: "Integration opening movement",
          submissionKey: randomUUID(),
        },
      });
    });
    return fixture;
  }
  it("rolls back a stock update without a matching movement", async () => {
    const { variant } = await createFixture();
    await expect(
      database.$transaction(async (tx) => {
        await tx.variant.update({
          where: { id: variant.id },
          data: { stock: 5 },
        });
      }),
    ).rejects.toThrow();
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variant.id } }))
        .stock,
    ).toBe(0);
  });
  it("rolls back a movement without the corresponding stock update", async () => {
    const { variant, actor } = await createFixture();
    await expect(
      database.$transaction(async (tx) => {
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            actorId: actor.id,
            delta: 3,
            reason: "restock",
            note: "Invalid unmatched integration movement",
            submissionKey: randomUUID(),
          },
        });
      }),
    ).rejects.toThrow();
    expect(
      await database.inventoryMovement.count({
        where: { variantId: variant.id },
      }),
    ).toBe(0);
  });
  it("allows exactly one concurrent decrement of the last copy and reconciles its ledger", async () => {
    const { variant, actor } = await stocked(1);
    const decrement = () =>
      database.$transaction(async (tx) => {
        const changed = await tx.variant.updateMany({
          where: { id: variant.id, stock: { gte: 1 } },
          data: { stock: { decrement: 1 } },
        });
        if (changed.count !== 1) return false;
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            actorId: actor.id,
            delta: -1,
            reason: "write_off",
            note: "Concurrent integration adjustment",
            submissionKey: randomUUID(),
          },
        });
        await tx.auditLog.create({
          data: {
            action: "test.inventory.adjust",
            entity: "variant",
            entityId: variant.id,
            actorId: actor.id,
          },
        });
        return true;
      });
    expect((await Promise.all([decrement(), decrement()])).sort()).toEqual([
      false,
      true,
    ]);
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variant.id } }))
        .stock,
    ).toBe(0);
    expect(
      (
        await database.inventoryMovement.aggregate({
          where: { variantId: variant.id },
          _sum: { delta: true },
        })
      )._sum.delta,
    ).toBe(0);
    expect(
      await database.inventoryMovement.count({
        where: { variantId: variant.id },
      }),
    ).toBe(2);
  });
  it("rolls back stock and movement if its audit write fails", async () => {
    const { variant, actor } = await stocked(2);
    await expect(
      database.$transaction(async (tx) => {
        await tx.variant.update({
          where: { id: variant.id },
          data: { stock: { decrement: 1 } },
        });
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            actorId: actor.id,
            delta: -1,
            reason: "adjustment",
            note: "Integration atomic audit rollback",
            submissionKey: randomUUID(),
          },
        });
        await tx.auditLog.create({
          data: {
            action: "test.inventory.adjust",
            entity: "variant",
            actorId: randomUUID(),
          },
        });
      }),
    ).rejects.toThrow();
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variant.id } }))
        .stock,
    ).toBe(2);
    expect(
      await database.inventoryMovement.count({
        where: { variantId: variant.id },
      }),
    ).toBe(1);
  });
  it("enforces nonnegative integer price and compare-at ordering", async () => {
    const { variant } = await createFixture();
    await expect(
      database.variant.update({
        where: { id: variant.id },
        data: { pricePoisha: -1 },
      }),
    ).rejects.toThrow();
    await expect(
      database.variant.update({
        where: { id: variant.id },
        data: { compareAtPricePoisha: 12344 },
      }),
    ).rejects.toThrow();
    expect(
      (await database.variant.findUniqueOrThrow({ where: { id: variant.id } }))
        .pricePoisha,
    ).toBe(12345);
  });
});

describe("guarded idempotent inventory service", () => {
  it("posts a duplicated concurrent submission only once with one matching audit", async () => {
    const fixture = await createAssuredFixture();
    const input = {
      variantId: fixture.variant.id,
      submissionKey: randomUUID(),
      delta: 3,
      reason: "restock",
      note: "Service fixture opening stock",
    };
    const results = await Promise.all([
      adjustInventory(fixture.session.id, input, database),
      adjustInventory(fixture.session.id, input, database),
    ]);
    expect(results[0].id === results[1].id).toBe(true);
    expect(
      (
        await database.variant.findUniqueOrThrow({
          where: { id: fixture.variant.id },
        })
      ).stock,
    ).toBe(3);
    expect(
      await database.inventoryMovement.count({
        where: { variantId: fixture.variant.id },
      }),
    ).toBe(1);
    expect(
      await database.auditLog.count({
        where: { entityId: fixture.variant.id, action: "inventory.adjust" },
      }),
    ).toBe(1);
    await expect(
      adjustInventory(fixture.session.id, { ...input, delta: 4 }, database),
    ).rejects.toThrow("different stock change");
  });
  it("allows exactly one independent subtraction of the last copy and denies staff", async () => {
    const fixture = await createAssuredFixture();
    await adjustInventory(
      fixture.session.id,
      {
        variantId: fixture.variant.id,
        submissionKey: randomUUID(),
        delta: 1,
        reason: "restock",
        note: "Service fixture receipt",
      },
      database,
    );
    const take = () =>
      adjustInventory(
        fixture.session.id,
        {
          variantId: fixture.variant.id,
          submissionKey: randomUUID(),
          delta: -1,
          reason: "write_off",
          note: "Service fixture write-off",
        },
        database,
      );
    const results = await Promise.allSettled([take(), take()]);
    expect(
      results.filter((result) => result.status === "fulfilled").length,
    ).toBe(1);
    expect(
      (
        await database.inventoryMovement.aggregate({
          where: { variantId: fixture.variant.id },
          _sum: { delta: true },
        })
      )._sum.delta,
    ).toBe(0);
    await database.user.update({
      where: { id: fixture.actor.id },
      data: { role: "staff" },
    });
    await expect(take()).rejects.toThrow();
  });
});
