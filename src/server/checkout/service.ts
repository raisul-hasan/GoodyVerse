import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient } from "../db/client";
import { getShoppingConfiguration, checkoutEnabled } from "../config/env";
import type { ShoppingConfiguration } from "../config/env-schema";
import {
  assertSameOrigin,
  readBoundedJson,
  verifiedClientAddress,
} from "../security/origin";
import { reserveRateLimit, RateLimitError } from "../security/rate-limit";
import { resolveOwner, type CustomerResolver } from "../shopping/owner";
import { ShoppingError } from "../shopping/policy";
import { shoppingPrivateHeaders } from "../shopping/service";
import { CommerceError } from "../commerce/policy";
import { commerceReadiness } from "../commerce/readiness";
import { readDeliveryChoices } from "../delivery/public";
import { createCodOrder, quoteCheckout } from "../orders/create";
import { orderCookie, readOrderToken } from "./cookies";

export function createCheckoutServices(
  database: DatabaseClient,
  configuration: ShoppingConfiguration,
  resolver?: CustomerResolver,
  enabled = true,
) {
  const pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  return {
    async handle(request: Request) {
      const response = (data: unknown, status = 200, cookie?: string) => {
        const headers = new Headers(shoppingPrivateHeaders);
        if (cookie) headers.append("set-cookie", cookie);
        return Response.json(data, { status, headers });
      };
      const url = new URL(request.url),
        action = url.pathname.slice("/api/checkout/".length);
      if (
        !url.pathname.startsWith("/api/checkout/") ||
        url.search ||
        !["state", "areas", "quote", "place"].includes(action) ||
        request.method !== (action === "state" ? "GET" : "POST")
      )
        return response({ ok: false, error: "Not found." }, 404);
      if (!enabled && ["quote", "place"].includes(action))
        return response(
          { ok: false, error: "New orders are temporarily unavailable." },
          503,
        );
      let address: string;
      try {
        if (action !== "state")
          assertSameOrigin(request, configuration.BETTER_AUTH_URL);
        address = verifiedClientAddress(request, pepper);
      } catch {
        return response(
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
            scope: "checkout-ip",
            identifier: address,
            limit: 120,
            windowMs: 900000,
          },
          pepper,
        );
        const body =
          action === "state" ? {} : await readBoundedJson(request, 16384);
        if (action === "areas")
          return response({
            ok: true,
            choices: await readDeliveryChoices(body, database),
          });
        if (action === "state") {
          const owner = await resolveOwner(request.headers, database, resolver);
          const user =
            owner.kind === "customer"
              ? await database.user.findUnique({
                  where: { id: owner.userId },
                  select: { email: true },
                })
              : null;
          return response({
            ok: true,
            ready: enabled && (await commerceReadiness(database)).ready,
            choices: await readDeliveryChoices({}, database),
            customer: owner.kind === "customer",
            email: user?.email ?? null,
          });
        }
        const owner = await resolveOwner(request.headers, database, resolver);
        await reserveRateLimit(
          database,
          {
            scope:
              action === "place"
                ? "checkout-place-owner"
                : "checkout-quote-owner",
            identifier: owner.kind === "customer" ? owner.userId : owner.hash,
            limit: action === "place" ? 20 : 60,
            windowMs: 900000,
          },
          pepper,
        );
        if (action === "quote")
          return response({
            ok: true,
            quote: await quoteCheckout(database, owner, body, pepper),
          });
        const result = await createCodOrder(
          database,
          owner,
          body,
          pepper,
          readOrderToken(request.headers),
        );
        const cookie = result.guest
          ? orderCookie(
              result.guest.token,
              (result.guest.session.expiresAt.getTime() - Date.now()) / 1000,
            )
          : undefined;
        return response(
          { ok: true, orderId: result.orderId, duplicate: result.duplicate },
          200,
          cookie,
        );
      } catch (error) {
        if (error instanceof RateLimitError) {
          const reply = response({ ok: false, error: error.message }, 429);
          reply.headers.set("Retry-After", String(error.retryAfter));
          return reply;
        }
        if (error instanceof CommerceError || error instanceof ShoppingError)
          return response({ ok: false, error: error.message }, error.status);
        if (error instanceof z.ZodError)
          return response(
            { ok: false, error: "Check the checkout fields and try again." },
            400,
          );
        return response(
          {
            ok: false,
            error:
              "Checkout could not complete. Keep this page open and try again.",
          },
          503,
        );
      }
    },
  };
}
export function getCheckoutServices() {
  return createCheckoutServices(
    getDatabase(),
    getShoppingConfiguration(),
    undefined,
    checkoutEnabled(),
  );
}
