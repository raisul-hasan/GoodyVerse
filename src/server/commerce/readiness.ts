import "server-only";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import { readPublishedPolicy } from "./settings";
import { zoneSchema } from "../delivery/schemas";
export async function commerceReadiness(
  database: DatabaseClient | Prisma.TransactionClient = getDatabase(),
) {
  const policy = await readPublishedPolicy(database);
  const zones = await database.deliveryZone.findMany({
    where: {
      status: "published",
      publishedAt: { lte: new Date() },
      areas: { some: { isActive: true } },
    },
    select: { publishedRevision: { select: { data: true } } },
  });
  const hasCodDelivery = zones.some((zone) => {
    const data = zoneSchema.safeParse(zone.publishedRevision?.data);
    return data.success && data.data.codAvailable;
  });
  return {
    ready: Boolean(policy?.legalCurrent && hasCodDelivery),
    hasPolicy: Boolean(policy),
    legalCurrent: policy?.legalCurrent ?? false,
    hasCodDelivery,
  };
}
