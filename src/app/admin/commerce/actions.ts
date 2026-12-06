"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { readPasswordSession } from "@/server/auth/admin-session";
import { getAuthConfiguration } from "@/server/config/env";
import { assertSameOrigin } from "@/server/security/origin";
import { CommerceError } from "@/server/commerce/policy";
import {
  getCommerceEditor,
  saveCommercePolicy,
  publishCommercePolicy,
} from "@/server/commerce/settings";
import { commerceReadiness } from "@/server/commerce/readiness";
async function perform(input: unknown, publish: boolean) {
  try {
    const requestHeaders = new Headers(await headers()),
      base = getAuthConfiguration().BETTER_AUTH_URL;
    assertSameOrigin(new Request(base, { headers: requestHeaders }), base);
    const session = await readPasswordSession(requestHeaders);
    if (!session) throw new CommerceError("Sign in again before saving.", 403);
    if (publish) await publishCommercePolicy(session.id, input);
    else await saveCommercePolicy(session.id, input);
    const data = {
      editor: await getCommerceEditor(session.id),
      readiness: await commerceReadiness(),
    };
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
export async function saveCommerceAction(input: unknown) {
  return perform(input, false);
}
export async function publishCommerceAction(input: unknown) {
  return perform(input, true);
}
