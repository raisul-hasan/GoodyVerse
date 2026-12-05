import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { shoppingCookieName, guestSeconds } from "./policy";
export const newShoppingToken = () => randomBytes(32).toString("base64url");
export function tokenHash(
  purpose: "guest" | "share" | "request",
  value: string,
) {
  return createHash("sha256")
    .update(`shopping:${purpose}:${value}`)
    .digest("hex");
}
export function readGuestToken(headers: Headers): string | null {
  const values = (headers.get("cookie") ?? "")
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(shoppingCookieName + "="));
  if (values.length !== 1) return null;
  const token = values[0].slice(shoppingCookieName.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
export function shoppingCookie(token: string | null) {
  if (token !== null && !/^[A-Za-z0-9_-]{43}$/.test(token))
    throw new Error("Invalid shopping capability.");
  return `${shoppingCookieName}=${token ?? ""}; Path=/; Max-Age=${token === null ? 0 : guestSeconds}; HttpOnly; Secure; SameSite=Lax`;
}
