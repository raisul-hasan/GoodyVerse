import "server-only";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { z } from "zod";
import { CommerceError, parseCommerce } from "../commerce/policy";
import { deliveryChoicesSchema, zoneSchema, normalizePlace } from "./schemas";
type Reader = DatabaseClient | Prisma.TransactionClient;
export async function readPublishedDeliveryArea(
  rawId: unknown,
  database: Reader = getDatabase(),
) {
  const id = parseCommerce(
    z.uuid(),
    rawId,
    "Choose a published delivery area.",
  );
  const row = await database.deliveryArea.findFirst({
    where: {
      id,
      isActive: true,
      zone: { status: "published", publishedAt: { lte: new Date() } },
    },
    include: {
      revision: true,
      zone: { select: { publishedRevisionId: true } },
    },
  });
  const data = zoneSchema.safeParse(row?.revision.data);
  if (!row || row.revisionId !== row.zone.publishedRevisionId || !data.success)
    throw new CommerceError(
      "Delivery is no longer available for this area. Choose an area again.",
      409,
    );
  return {
    id: row.id,
    zoneId: row.zoneId,
    revisionId: row.revisionId,
    division: row.division,
    district: row.district,
    area: row.area,
    data: data.data,
  };
}
export async function readDeliveryChoices(
  raw: unknown = {},
  database: Reader = getDatabase(),
) {
  const input = parseCommerce(deliveryChoicesSchema, raw);
  const where = {
    isActive: true,
    zone: { status: "published" as const, publishedAt: { lte: new Date() } },
    ...(input.division
      ? {
          division: {
            equals: normalizePlace(input.division),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(input.district
      ? {
          district: {
            equals: normalizePlace(input.district),
            mode: "insensitive" as const,
          },
        }
      : {}),
  };
  if (!input.division) {
    const rows = await database.deliveryArea.findMany({
      where,
      distinct: ["division"],
      select: { division: true },
      orderBy: { division: "asc" },
    });
    return {
      divisions: [...new Set(rows.map((row) => row.division))],
      districts: [],
      areas: [],
    };
  }
  if (!input.district) {
    const rows = await database.deliveryArea.findMany({
      where,
      distinct: ["district"],
      select: { district: true },
      orderBy: { district: "asc" },
    });
    return {
      divisions: [],
      districts: [...new Set(rows.map((row) => row.district))],
      areas: [],
    };
  }
  const rows = await database.deliveryArea.findMany({
    where,
    select: {
      id: true,
      area: true,
      revisionId: true,
      zone: { select: { publishedRevisionId: true } },
    },
    orderBy: [{ area: "asc" }, { id: "asc" }],
    take: 1000,
  });
  return {
    divisions: [],
    districts: [],
    areas: rows
      .filter((row) => row.revisionId === row.zone.publishedRevisionId)
      .map((row) => ({ id: row.id, name: row.area })),
  };
}
