import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";
import {
  CommerceError,
  parseCommerce,
  commerceTransaction,
  recordCommerceAudit,
} from "../commerce/policy";
import {
  saveZoneSchema,
  publishZoneSchema,
  zoneDraftSchema,
  zoneSchema,
  normalizePlace,
  areaIdentity,
} from "./schemas";
import { z } from "zod";
export async function getDeliveryEditor(
  sessionId: string,
  rawId: unknown = null,
  database: DatabaseClient = getDatabase(),
) {
  const id = parseCommerce(z.uuid().nullable(), rawId);
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "delivery.read");
    const zones = await transaction.deliveryZone.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      include: { draftRevision: true },
    });
    const row = id
      ? await transaction.deliveryZone.findUnique({
          where: { id },
          include: { draftRevision: true, publishedRevision: true },
        })
      : null;
    if (id && !row)
      throw new CommerceError("This delivery zone could not be found.", 404);
    return {
      id: row?.id ?? null,
      version: row?.version ?? 0,
      status: row?.status ?? "draft",
      data: row?.draftRevision
        ? zoneDraftSchema.parse(row.draftRevision.data)
        : {
            name: "",
            feePoisha: null,
            minDays: null,
            maxDays: null,
            codAvailable: null,
            areas: [],
          },
      published: row?.publishedRevision
        ? zoneSchema.parse(row.publishedRevision.data)
        : null,
      zones: zones.map((zone) => ({
        id: zone.id,
        version: zone.version,
        status: zone.status,
        name: zone.draftRevision
          ? zoneDraftSchema.parse(zone.draftRevision.data).name
          : "Unnamed draft",
      })),
    };
  });
}
export async function saveDeliveryZone(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(saveZoneSchema, raw);
  const data = {
    ...input.data,
    areas: input.data.areas.map((area) => ({
      division: normalizePlace(area.division),
      district: normalizePlace(area.district),
      area: normalizePlace(area.area),
    })),
  };
  return commerceTransaction(database, async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "delivery.write",
    );
    const old = input.id
      ? await transaction.deliveryZone.findUnique({ where: { id: input.id } })
      : null;
    if ((input.id && !old) || (old?.version ?? 0) !== input.version)
      throw new CommerceError(
        "This delivery draft changed. Reload before saving.",
        409,
      );
    const id = old?.id ?? randomUUID(),
      version = input.version + 1;
    if (old) {
      const claimed = await transaction.deliveryZone.updateMany({
        where: { id, version: input.version },
        data: {
          version,
          actorId: actor.user.id,
          ...(old.status === "archived" ? { status: "draft" } : {}),
        },
      });
      if (claimed.count !== 1)
        throw new CommerceError(
          "This delivery draft changed. Reload before saving.",
          409,
        );
    } else
      await transaction.deliveryZone.create({
        data: { id, version, actorId: actor.user.id },
      });
    const revision = await transaction.deliveryZoneRevision.create({
      data: { zoneId: id, revision: version, data, actorId: actor.user.id },
    });
    await transaction.deliveryZone.update({
      where: { id },
      data: { draftRevisionId: revision.id },
    });
    await recordCommerceAudit(
      transaction,
      actor.user.id,
      "delivery.write",
      "delivery_zone",
      id,
      version,
    );
    return { id, version };
  });
}
export async function publishDeliveryZone(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(publishZoneSchema, raw);
  try {
    return await commerceTransaction(database, async (transaction) => {
      const actor = await assertTransactionAdmin(
        transaction,
        sessionId,
        "delivery.publish",
      );
      const row = await transaction.deliveryZone.findUnique({
        where: { id: input.id },
        include: { draftRevision: true },
      });
      if (!row || row.version !== input.version)
        throw new CommerceError(
          "This zone changed. Reload before publishing.",
          409,
        );
      const version = input.version + 1;
      const claimed = await transaction.deliveryZone.updateMany({
        where: { id: row.id, version: input.version },
        data: { version, actorId: actor.user.id },
      });
      if (claimed.count !== 1)
        throw new CommerceError(
          "This zone changed. Reload before publishing.",
          409,
        );
      await transaction.deliveryArea.updateMany({
        where: { zoneId: row.id },
        data: { isActive: false },
      });
      if (input.operation === "publish") {
        const data = parseCommerce(
          zoneSchema,
          row.draftRevision?.data,
          "Complete the fee, delivery days, COD choice and at least one area before publishing.",
        );
        if (!row.draftRevision)
          throw new CommerceError("Save a complete delivery draft first.");
        for (const area of data.areas) {
          const areaKey = createHash("sha256")
            .update(areaIdentity(area))
            .digest("hex");
          await transaction.deliveryArea.upsert({
            where: { zoneId_areaKey: { zoneId: row.id, areaKey } },
            create: {
              ...area,
              areaKey,
              zoneId: row.id,
              revisionId: row.draftRevision.id,
              isActive: true,
            },
            update: {
              ...area,
              revisionId: row.draftRevision.id,
              isActive: true,
            },
          });
        }
        await transaction.deliveryZone.update({
          where: { id: row.id },
          data: {
            status: "published",
            publishedAt: new Date(),
            publishedRevisionId: row.draftRevision.id,
          },
        });
      } else
        await transaction.deliveryZone.update({
          where: { id: row.id },
          data: { status: "archived" },
        });
      await recordCommerceAudit(
        transaction,
        actor.user.id,
        "delivery.publish",
        "delivery_zone",
        row.id,
        version,
      );
      return { id: row.id, version };
    });
  } catch (error) {
    if (
      error !== null &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    )
      throw new CommerceError(
        "An area is already published in another zone, or this draft changed. Review the zones before trying again.",
        409,
      );
    throw error;
  }
}
