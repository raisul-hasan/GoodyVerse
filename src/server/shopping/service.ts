import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient } from "../db/client";
import { getShoppingConfiguration } from "../config/env";
import type { ShoppingConfiguration } from "../config/env-schema";
import {
  assertSameOrigin,
  verifiedClientAddress,
  readBoundedJson,
} from "../security/origin";
import { reserveRateLimit, RateLimitError } from "../security/rate-limit";
import { resolveOwner, type CustomerResolver } from "./owner";
import { readGuestToken, shoppingCookie } from "./cookies";
import { shoppingView, mutateCart } from "./cart";
import { mutateFavorites } from "./favorites";
import { changeSharing, readSharedFavorites } from "./sharing";
import { mergeGuestShopping } from "./merge";
import { emptySchema, shoppingReplySchema } from "./schemas";
import { ShoppingError, conflictMessage } from "./policy";
export const shoppingPrivateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie",
};
const actionSchema = z.enum([
  "state",
  "add",
  "update",
  "remove",
  "add-favorites",
  "favorite-save",
  "favorite-remove",
  "share-create",
  "share-revoke",
  "shared-read",
  "merge",
]);
function reportUnavailable(stage: "setup" | "request", error: unknown) {
  // Fixed categories only: native messages/causes may contain private values.
  const code =
    error !== null && typeof error === "object" && "code" in error
      ? error.code
      : null;
  const category =
    typeof code === "string" &&
    ["P1001", "P1002", "P1008", "P1017", "P2024", "P2028"].includes(code)
      ? code
      : "unexpected";
  console.error(`Shopping unavailable (${stage}; ${category}).`);
  if (code === "P2028") {
    const meta =
      error !== null && typeof error === "object" && "meta" in error
        ? error.meta
        : null;
    const detail =
      meta !== null &&
      typeof meta === "object" &&
      "error" in meta &&
      typeof meta.error === "string"
        ? meta.error
        : "";
    const message = error instanceof Error ? error.message : "";
    // Inspect locally; only the fixed classification below may leave this function.
    const diagnostic = `${detail}\n${message}`;
    const phase =
      /Unable to start a transaction|start.*transaction.*timed out|transaction.*start.*timeout/i.test(
        diagnostic,
      )
        ? "before-start"
        : /expired|already closed/i.test(diagnostic)
          ? "after-start"
          : "unknown";
    console.error(`Shopping transaction phase (${phase}).`);
  }
}
function reply(
  data: z.input<typeof shoppingReplySchema>,
  status = 200,
  cookie?: string,
) {
  const headers = new Headers(shoppingPrivateHeaders);
  if (cookie) headers.append("set-cookie", cookie);
  return Response.json(shoppingReplySchema.parse(data), { status, headers });
}
export function createShoppingServices(
  database: DatabaseClient,
  configuration: ShoppingConfiguration,
  resolver?: CustomerResolver,
) {
  const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  return {
    async handle(request: Request) {
      const url = new URL(request.url);
      const checked = actionSchema.safeParse(
        url.pathname.slice("/api/shopping/".length),
      );
      if (
        !url.pathname.startsWith("/api/shopping/") ||
        !checked.success ||
        url.search ||
        request.method !== (checked.data === "state" ? "GET" : "POST")
      )
        return reply({ ok: false, error: "Not found." }, 404);
      const action = checked.data;
      let address: string;
      try {
        if (action !== "state")
          assertSameOrigin(request, configuration.BETTER_AUTH_URL);
        address = verifiedClientAddress(request, pepper);
      } catch {
        return reply(
          {
            ok: false,
            error: "Open the secure preview and reload before trying again.",
          },
          403,
        );
      }
      try {
        await reserveRateLimit(
          database,
          {
            scope:
              action === "state"
                ? "shopping-read"
                : action === "shared-read"
                  ? "shopping-shared-read"
                  : "shopping-write-ip",
            identifier: address,
            limit:
              action === "state" ? 240 : action === "shared-read" ? 60 : 120,
            windowMs: ["state", "shared-read"].includes(action)
              ? 60_000
              : 900_000,
          },
          pepper,
        );
        const body =
          action === "state" ? {} : await readBoundedJson(request, 16384);
        if (action === "shared-read")
          return reply({
            ok: true,
            shared: await readSharedFavorites(database, body),
          });
        const owner = await resolveOwner(request.headers, database, resolver);
        if (action === "state")
          return reply({
            ok: true,
            state: await shoppingView(database, owner, request.headers),
          });
        const identifier =
          owner.kind === "customer" ? owner.userId : owner.hash;
        await reserveRateLimit(
          database,
          {
            scope: "shopping-write-owner",
            identifier,
            limit: 60,
            windowMs: 900_000,
          },
          pepper,
        );
        if (action === "add-favorites" || action === "share-create")
          await reserveRateLimit(
            database,
            {
              scope: "shopping-bulk-share",
              identifier,
              limit: 10,
              windowMs: 900_000,
            },
            pepper,
          );
        let cookie: string | undefined =
          owner.kind === "guest" && owner.fresh
            ? shoppingCookie(owner.token)
            : undefined;
        let result:
          z.infer<typeof import("./schemas").operationResultSchema> | undefined;
        let shareLink: string | null = null;
        if (["add", "update", "remove", "add-favorites"].includes(action)) {
          result = await mutateCart(
            database,
            owner,
            z.enum(["add", "update", "remove", "add-favorites"]).parse(action),
            body,
          );
        } else if (action === "favorite-save" || action === "favorite-remove") {
          await mutateFavorites(database, owner, action, body);
        } else if (action === "share-create" || action === "share-revoke") {
          shareLink = await changeSharing(
            database,
            owner,
            action,
            body,
            configuration.BETTER_AUTH_URL,
          );
        } else {
          emptySchema.parse(body);
          if (owner.kind !== "customer")
            throw new ShoppingError(
              "Sign in to bring guest items into your account.",
              401,
            );
          const merged = await mergeGuestShopping(
            database,
            owner,
            readGuestToken(request.headers),
          );
          if (merged === "pending")
            throw new ShoppingError(
              "Your guest lists are safe. Make room if needed and retry bringing them into your account.",
              409,
            );
          cookie = shoppingCookie(null);
        }
        const stateHeaders = new Headers(request.headers);
        if (cookie === shoppingCookie(null)) stateHeaders.delete("cookie"); // Only suppress the now-consumed guest indicator; owner is already verified.
        const state = await shoppingView(database, owner, stateHeaders);
        return reply(
          {
            ok: true,
            state,
            ...(result ? { result } : {}),
            ...(shareLink ? { shareLink } : {}),
          },
          200,
          cookie,
        );
      } catch (error) {
        if (error instanceof RateLimitError) {
          const response = reply({ ok: false, error: error.message }, 429);
          response.headers.set("Retry-After", String(error.retryAfter));
          return response;
        }
        if (error instanceof ShoppingError)
          // A stale-session background read returns no data; mutations retain HTTP 401.
          return reply(
            { ok: false, error: error.message },
            action === "state" && error.status === 401 ? 200 : error.status,
          );
        if (error instanceof z.ZodError)
          return reply(
            {
              ok: false,
              error: "Check the requested items, quantities and options.",
            },
            400,
          );
        if (error instanceof RangeError)
          return reply(
            {
              ok: false,
              error:
                "Cart amount exceeds the supported limit. Reduce the quantity.",
            },
            400,
          );
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          ["P2034", "P2002"].includes(String(error.code))
        )
          return reply({ ok: false, error: conflictMessage }, 409);
        reportUnavailable("request", error);
        return reply(
          {
            ok: false,
            error: "Shopping is temporarily unavailable. Please try again.",
          },
          503,
        );
      }
    },
  };
}
export function getShoppingServices() {
  try {
    return createShoppingServices(getDatabase(), getShoppingConfiguration());
  } catch (error) {
    reportUnavailable("setup", error);
    throw error;
  }
}
