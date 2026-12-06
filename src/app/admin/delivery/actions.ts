"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { readPasswordSession } from "@/server/auth/admin-session";
import { getAuthConfiguration } from "@/server/config/env";
import { assertSameOrigin } from "@/server/security/origin";
import { CommerceError } from "@/server/commerce/policy";
import {
  getDeliveryEditor,
  saveDeliveryZone,
  publishDeliveryZone,
} from "@/server/delivery/admin";
async function perform(input: unknown, publish: boolean) {
  try {
    const requestHeaders = new Headers(await headers()),
      base = getAuthConfiguration().BETTER_AUTH_URL;
    assertSameOrigin(new Request(base, { headers: requestHeaders }), base);
    const session = await readPasswordSession(requestHeaders);
    if (!session) throw new CommerceError("Sign in again before saving.", 403);
    const saved = publish
      ? await publishDeliveryZone(session.id, input)
      : await saveDeliveryZone(session.id, input);
    const data = await getDeliveryEditor(session.id, saved.id);
    revalidatePath("/admin/delivery");
    revalidatePath("/admin/commerce");
    if (publish) revalidatePath("/", "layout");
    return { ok: true as const, data };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof CommerceError
          ? error.message
          : "This request could not complete. Check your sign-in and reload before trying again.",
    };
  }
}
export async function saveDeliveryAction(input: unknown) {
  return perform(input, false);
}
export async function publishDeliveryAction(input: unknown) {
  return perform(input, true);
}
