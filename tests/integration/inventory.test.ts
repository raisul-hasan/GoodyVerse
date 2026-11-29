import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createFixture, database } from "./setup";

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
