import "server-only";
import { z } from "zod";
import type { Prisma } from "../db/client";
const notificationSchema = z.strictObject({
  orderId: z.uuid(),
  eventId: z.uuid(),
  template: z.enum([
    "order_received",
    "order_confirmed",
    "order_packed",
    "order_shipped",
    "order_delivered",
    "order_cancelled",
    "cod_collected",
  ]),
});
/** Queue references only. No provider, recipient copy or delivery worker is enabled. */
export async function queueOrderNotification(
  transaction: Prisma.TransactionClient,
  input: z.infer<typeof notificationSchema>,
) {
  const data = notificationSchema.parse(input);
  return transaction.notificationQueue.create({
    data: { ...data, key: `${data.eventId}:${data.template}` },
  });
}
