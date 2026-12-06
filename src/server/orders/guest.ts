import "server-only";
import type { Prisma } from "../db/client";
import { newOrderToken, orderDigest } from "../checkout/cookies";
import { CommerceError, orderGuestSeconds } from "../commerce/policy";
export async function findGuestOrderSession(
  database: Prisma.TransactionClient,
  token: string | null,
) {
  return token
    ? database.guestOrderSession.findFirst({
        where: {
          tokenDigest: orderDigest("capability", token),
          expiresAt: { gt: new Date() },
        },
      })
    : null;
}
/** Capability plaintext exists only in the response cookie; persistence stores its digest. */
export async function ensureGuestOrderSession(
  transaction: Prisma.TransactionClient,
  token: string | null,
) {
  const existing = await findGuestOrderSession(transaction, token);
  if (existing) return { session: existing, token: token! };
  const fresh = newOrderToken();
  const session = await transaction.guestOrderSession.create({
    data: {
      tokenDigest: orderDigest("capability", fresh),
      expiresAt: new Date(Date.now() + orderGuestSeconds * 1000),
    },
  });
  return { session, token: fresh };
}
/** Only a separately validated original owner-bound receipt can recover a lost response. */
export async function recoverGuestOrderSession(
  transaction: Prisma.TransactionClient,
  id: string,
  token: string | null,
) {
  const session = await transaction.guestOrderSession.findFirst({
    where: { id, expiresAt: { gt: new Date() } },
  });
  if (!session)
    throw new CommerceError("This guest order session has expired.", 403);
  if (token && session.tokenDigest === orderDigest("capability", token))
    return { session, token };
  const fresh = newOrderToken();
  const updated = await transaction.guestOrderSession.update({
    where: { id },
    data: { tokenDigest: orderDigest("capability", fresh) },
  });
  return { session: updated, token: fresh };
}
