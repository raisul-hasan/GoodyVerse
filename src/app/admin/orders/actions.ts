"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { readPasswordSession } from "@/server/auth/admin-session";
import { getAuthConfiguration } from "@/server/config/env";
import { assertSameOrigin } from "@/server/security/origin";
import { CommerceError } from "@/server/commerce/policy";
import { transitionOrder } from "@/server/orders/transition";
import { collectCod } from "@/server/payments/cod";
import { readAdminOrder } from "@/server/orders/read";
import { reserveRateLimit, RateLimitError } from "@/server/security/rate-limit";
import { getDatabase } from "@/server/db/client";
async function perform(input: unknown, settlement: boolean) {
  try {
    const requestHeaders = new Headers(await headers()),
      base = getAuthConfiguration().BETTER_AUTH_URL;
    assertSameOrigin(new Request(base, { headers: requestHeaders }), base);
    const session = await readPasswordSession(requestHeaders);
    if (!session)
      throw new CommerceError("Sign in again before changing an order.", 403);
    await reserveRateLimit(
      getDatabase(),
      {
        scope: "admin-order-write",
        identifier: session.user.id,
        limit: 60,
        windowMs: 900000,
      },
      Buffer.from(getAuthConfiguration().RATE_LIMIT_PEPPER, "base64"),
    );
    const result = settlement
      ? await collectCod(session.id, input)
      : await transitionOrder({ kind: "admin", sessionId: session.id }, input);
    const data = await readAdminOrder(session.id, { id: result.id });
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${result.id}`);
    revalidatePath("/account/orders");
    return { ok: true as const, data };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof CommerceError || error instanceof RateLimitError
          ? error.message
          : "This request could not complete. Check your sign-in and reload before retrying the same request.",
    };
  }
}
export async function transitionOrderAction(input: unknown) {
  return perform(input, false);
}
export async function collectCodAction(input: unknown) {
  return perform(input, true);
}
