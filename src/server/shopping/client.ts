"use client";
import { z } from "zod";
import { shoppingReplySchema } from "./schemas";
z.config({ jitless: true });
export type ShoppingAction =
  | "add"
  | "update"
  | "remove"
  | "add-favorites"
  | "favorite-save"
  | "favorite-remove"
  | "share-create"
  | "share-revoke"
  | "merge";
export class ShoppingClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}
export async function requestShopping(
  action: ShoppingAction | "state" | "shared-read",
  body: Record<string, unknown> = {},
) {
  let response: Response;
  try {
    response = await fetch(`/api/shopping/${action}`, {
      method: action === "state" ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      // This read cannot mutate data and may finish after document navigation.
      keepalive: action === "state",
      ...(action === "state"
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new ShoppingClientError(
      "The connection failed. Retry the same change when you are online.",
      0,
    );
  }
  const checked = shoppingReplySchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!checked.success)
    throw new ShoppingClientError(
      "Shopping could not be refreshed. Please try again.",
      response.status,
    );
  if (!response.ok || !checked.data.ok)
    throw new ShoppingClientError(
      checked.data.error ?? "Shopping could not complete.",
      response.status,
    );
  return checked.data;
}
