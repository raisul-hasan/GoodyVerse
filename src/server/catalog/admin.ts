import "server-only";
import { getDatabase, type DatabaseClient } from "../db/client";
import { assertTransactionAdmin } from "../auth/admin-session";

export async function getCatalogSummary(
  sessionId: string,
  database: DatabaseClient = getDatabase(),
) {
  return database.$transaction(async (transaction) => {
    await assertTransactionAdmin(transaction, sessionId, "catalog.read");
    const [products, drafts, media] = await Promise.all([
      transaction.product.count(),
      transaction.product.count({ where: { status: "draft" } }),
      transaction.mediaAsset.count({ where: { status: "ready" } }),
    ]);
    return { products, drafts, media };
  });
}
