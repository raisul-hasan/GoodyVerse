import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { orderGuestCookieName, orderGuestSeconds } from "../commerce/policy";
export const newOrderToken = () => randomBytes(32).toString("base64url");
export function orderDigest(
  purpose: "capability" | "input" | "quote" | "owner" | "request",
  value: string,
) {
  return createHash("sha256")
    .update(`commerce:v1:${purpose}:${value}`)
    .digest("hex");
}
export function readOrderToken(headers: Headers) {
  const values = (headers.get("cookie") ?? "")
    .split(";")
    .map((v) => v.trim())
    .filter((v) => v.startsWith(orderGuestCookieName + "="));
  if (values.length !== 1) return null;
  const token = values[0].slice(orderGuestCookieName.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
export function orderCookie(token: string | null, seconds = orderGuestSeconds) {
  if (token !== null && !/^[A-Za-z0-9_-]{43}$/.test(token))
    throw new Error("Invalid order capability.");
  return `${orderGuestCookieName}=${token ?? ""}; Path=/; Max-Age=${token === null ? 0 : Math.max(0, Math.min(orderGuestSeconds, Math.floor(seconds)))}; HttpOnly; Secure; SameSite=Lax`;
}
