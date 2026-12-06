import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient } from "../db/client";
import {
  CommerceError,
  commerceTransaction,
  parseCommerce,
} from "../commerce/policy";
import { versionSchema } from "../commerce/schemas";
import { assertOwner, type CustomerOwner } from "../shopping/owner";
import { findGuestOrderSession } from "./guest";
import { orderDigest } from "../checkout/cookies";
export const claimOrderSchema = z.strictObject({
  id: z.uuid(),
  version: versionSchema,
  requestId: z.uuid(),
});
export async function guestClaimCandidates(
  owner: CustomerOwner,
  token: string | null,
  database: DatabaseClient = getDatabase(),
) {
  return commerceTransaction(database, async (tx) => {
    await assertOwner(tx, owner);
    const guest = await findGuestOrderSession(tx, token);
    if (!guest) return [];
    const user = await tx.user.findUniqueOrThrow({
      where: { id: owner.userId },
      select: { email: true },
    });
    if (!user.email) return [];
    const rows = await tx.order.findMany({
      where: {
        guestSessionId: guest.id,
        userId: null,
        contactSnapshot: { path: ["email"], equals: user.email.toLowerCase() },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: { id: true, version: true, number: true, createdAt: true },
    });
    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  });
}
export async function claimGuestOrder(
  owner: CustomerOwner,
  token: string | null,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(claimOrderSchema, raw),
    digest = orderDigest("request", JSON.stringify(input));
  return commerceTransaction(database, async (tx) => {
    await assertOwner(tx, owner);
    const guest = await findGuestOrderSession(tx, token);
    if (!guest)
      throw new CommerceError(
        "This guest order is unavailable in your current session.",
        404,
      );
    const user = await tx.user.findUniqueOrThrow({
      where: { id: owner.userId },
      select: { email: true },
    });
    const row = await tx.order.findFirst({
        where: { id: input.id, guestSessionId: guest.id },
      }),
      contact = z.object({ email: z.email() }).safeParse(row?.contactSnapshot);
    if (
      !row ||
      !user.email ||
      !contact.success ||
      contact.data.email.toLowerCase() !== user.email.toLowerCase()
    )
      throw new CommerceError(
        "This guest order is unavailable in your current session.",
        404,
      );
    const existing = await tx.orderEvent.findUnique({
      where: { requestId: input.requestId },
    });
    if (existing) {
      if (
        existing.orderId !== row.id ||
        existing.kind !== "claimed" ||
        existing.actorId !== owner.userId ||
        existing.requestDigest !== digest ||
        row.userId !== owner.userId
      )
        throw new CommerceError(
          "This request belongs to a different order action.",
          409,
        );
      return { id: row.id, duplicate: true };
    }
    if (
      row.userId !== null ||
      row.claimedAt !== null ||
      row.version !== input.version
    )
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    const changed = await tx.order.updateMany({
      where: {
        id: row.id,
        version: input.version,
        userId: null,
        guestSessionId: guest.id,
      },
      data: {
        userId: owner.userId,
        claimedAt: new Date(),
        version: { increment: 1 },
      },
    });
    if (changed.count !== 1)
      throw new CommerceError(
        "This order changed. Reload its latest details.",
        409,
      );
    await tx.orderEvent.create({
      data: {
        orderId: row.id,
        key: `${row.id}:claimed`,
        kind: "claimed",
        actorKind: "customer",
        actorId: owner.userId,
        requestId: input.requestId,
        requestDigest: digest,
        data: { version: row.version + 1 },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: owner.userId,
        action: "customer.order.claimed",
        entity: "order",
        entityId: row.id,
        after: { version: row.version + 1 },
      },
    });
    return { id: row.id, duplicate: false };
  });
}
