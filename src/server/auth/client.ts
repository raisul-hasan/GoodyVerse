"use client";
import { z } from "zod";

// Retain full interpreted validation without probing eval under the strict browser CSP.
z.config({ jitless: true });

const replySchema = z.object({
  ok: z.boolean(),
  error: z.string().max(250).optional(),
  next: z
    .enum([
      "/admin",
      "/sign-in/admin",
      "/sign-in/admin/enroll",
      "/sign-in/admin/two-factor",
    ])
    .optional(),
  secret: z
    .string()
    .regex(/^[A-Z2-7]{32}$/)
    .optional(),
  qrCode: z
    .string()
    .max(100000)
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  recoveryCodes: z
    .array(z.string().regex(/^(?:[a-f0-9]{8}-){4}[a-f0-9]{8}$/))
    .length(10)
    .optional(),
});
async function send(path: string, body: unknown) {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new Error("The connection failed. Please try again.");
  }
  const parsed = replySchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success)
    throw new Error("This request could not complete. Please try again.");
  if (!response.ok || !parsed.data.ok)
    throw new Error(
      parsed.data.error ?? "This request could not complete. Please try again.",
    );
  return parsed.data;
}
export function signInAdministrator(body: { email: string; password: string }) {
  return send("/api/auth/sign-in/email", body);
}
export function postAdminAuth(
  action: "enroll" | "confirm" | "verify" | "recover" | "logout",
  body: unknown = {},
) {
  return send(`/api/admin-auth/${action}`, body);
}
