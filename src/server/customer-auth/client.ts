"use client";
import { z } from "zod";
z.config({ jitless: true });
const replySchema = z.strictObject({
  ok: z.boolean(),
  error: z.string().max(250).optional(),
  message: z.string().max(250).optional(),
  next: z.enum(["/account", "/sign-in"]).optional(),
});
export async function postCustomerAuth(
  action:
    | "register"
    | "sign-in"
    | "sign-out"
    | "request-verification"
    | "request-reset"
    | "verify-email"
    | "reset-password",
  body: unknown = {},
) {
  let response: Response;
  try {
    response = await fetch(`/api/customer-auth/${action}`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("The connection failed. Please try again.");
  }
  const result = replySchema.safeParse(await response.json().catch(() => null));
  if (!result.success)
    throw new Error("This request could not complete. Please try again.");
  if (!response.ok || !result.data.ok)
    throw new Error(
      result.data.error ?? "This request could not complete. Please try again.",
    );
  return result.data;
}
