import "server-only";
import { getDatabase } from "../db/client";
import { getCustomerConfiguration } from "../config/env";
import { assertTransactionAdmin } from "../auth/admin-session";
import { appendAudit } from "../audit/service";
import { readPreviewMessages } from "../email/preview-provider";
export async function getPrivatePreviewMail(sessionId: string) {
  const configuration = getCustomerConfiguration();
  await getDatabase().$transaction(async (transaction) => {
    const actor = await assertTransactionAdmin(
      transaction,
      sessionId,
      "auth.preview-mail.read",
    );
    await appendAudit(transaction, {
      actorId: actor.user.id,
      action: "auth.preview-mail.read",
      entity: "user",
      entityId: actor.user.id,
    });
  });
  return readPreviewMessages(configuration);
}
