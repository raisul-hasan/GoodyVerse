import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import {
  CommerceError,
  commerceTransaction,
  parseCommerce,
} from "../commerce/policy";
import {
  checkoutContactSchema,
  checkoutAddressSchema,
} from "../checkout/schemas";
import { zoneSchema } from "../delivery/schemas";
import {
  orderIdentitySchema,
  orderLookupSchema,
  orderListSchema,
} from "./schemas";
import {
  orderOwnerWhere,
  resolveOrderAuthority,
  type OrderAuthority,
} from "./access";
import { assertTransactionAdmin } from "../auth/admin-session";
import { keyedDigest } from "../security/crypto";
import { getShoppingConfiguration } from "../config/env";
import {
  assertSameOrigin,
  verifiedClientAddress,
  readBoundedJson,
} from "../security/origin";
import { reserveRateLimit, RateLimitError } from "../security/rate-limit";
import { shoppingPrivateHeaders } from "../shopping/service";
import { ShoppingError } from "../shopping/policy";
import { transitionOrder } from "./transition";
import { guestClaimCandidates, claimGuestOrder } from "./claim";
import { readOrderToken } from "../checkout/cookies";
import { assertOwner, type CustomerOwner } from "../shopping/owner";
import { shoppingView } from "../shopping/cart";
import { listAddresses } from "../addresses/service";
const detailInclude = {
  items: { orderBy: { id: "asc" as const } },
  events: { orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
  payment: { select: { status: true, method: true, amountPoisha: true } },
} satisfies Prisma.OrderInclude;
type Detail = Prisma.OrderGetPayload<{ include: typeof detailInclude }>;
const addressSchema = checkoutAddressSchema.extend({
  division: z.string(),
  district: z.string(),
  area: z.string(),
});
export function orderDetailDto(order: Detail) {
  const zone = zoneSchema.parse(order.zoneSnapshot);
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    paymentStatus: order.paymentStatus,
    version: order.version,
    createdAt: order.createdAt.toISOString(),
    contact: checkoutContactSchema.parse(order.contactSnapshot),
    address: addressSchema.parse(order.addressSnapshot),
    subtotalPoisha: order.subtotalPoisha,
    deliveryPoisha: order.deliveryPoisha,
    vatPoisha: order.vatPoisha,
    addedVatPoisha: order.addedVatPoisha,
    totalPoisha: order.totalPoisha,
    requiresPhoneConfirmation: order.requiresPhoneConfirmation,
    phoneConfirmed: !!order.phoneConfirmedAt,
    carrier: order.carrier,
    trackingReference: order.trackingReference,
    delivery: { name: zone.name, minDays: zone.minDays, maxDays: zone.maxDays },
    items: order.items.map((item) => ({
      id: item.id,
      title: item.title,
      sku: item.sku,
      edition: item.edition,
      format: item.format,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      unitPricePoisha: item.unitPricePoisha,
      totalPoisha: item.totalPoisha,
      vatPoisha: item.vatPoisha,
    })),
    events: order.events.map((event) => ({
      id: event.id,
      kind: event.kind,
      createdAt: event.createdAt.toISOString(),
    })),
    payment: order.payment,
  };
}
export async function readOrder(
  authority: OrderAuthority,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderIdentitySchema, raw);
  return commerceTransaction(database, async (tx) => {
    const where = await orderOwnerWhere(tx, authority),
      row = await tx.order.findFirst({
        where: { id: input.id, ...where },
        include: detailInclude,
      });
    if (!row)
      throw new CommerceError(
        "This order is unavailable in your current session.",
        404,
      );
    return orderDetailDto(row);
  });
}
export async function lookupOrder(
  authority: OrderAuthority,
  raw: unknown,
  pepper: Uint8Array,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderLookupSchema, raw);
  return commerceTransaction(database, async (tx) => {
    const where = await orderOwnerWhere(tx, authority),
      row = await tx.order.findFirst({
        where: {
          ...where,
          number: input.number,
          phoneDigest: keyedDigest(`commerce:phone:v1:${input.phone}`, pepper),
        },
        include: detailInclude,
      });
    if (!row)
      throw new CommerceError(
        "No matching order is available in your current session.",
        404,
      );
    return orderDetailDto(row);
  });
}
export async function listCustomerOrders(
  authority: OrderAuthority,
  raw: unknown = {},
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderListSchema, raw);
  if (authority.kind !== "customer")
    throw new CommerceError("Sign in to view your account orders.", 401);
  return commerceTransaction(database, async (tx) => {
    const where = {
      ...(await orderOwnerWhere(tx, authority)),
      ...(input.status ? { status: input.status } : {}),
    };
    const [rows, count] = await Promise.all([
      tx.order.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * 20,
        take: 20,
        select: {
          id: true,
          number: true,
          status: true,
          paymentStatus: true,
          totalPoisha: true,
          createdAt: true,
        },
      }),
      tx.order.count({ where }),
    ]);
    return {
      rows: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
      count,
      page: input.page,
    };
  });
}
export async function listAdminOrders(
  sessionId: string,
  raw: unknown = {},
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderListSchema, raw);
  return commerceTransaction(database, async (tx) => {
    await assertTransactionAdmin(tx, sessionId, "orders.read");
    const where = input.status ? { status: input.status } : {};
    const [rows, count] = await Promise.all([
      tx.order.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * 20,
        take: 20,
        select: {
          id: true,
          number: true,
          status: true,
          paymentStatus: true,
          totalPoisha: true,
          createdAt: true,
          requiresPhoneConfirmation: true,
        },
      }),
      tx.order.count({ where }),
    ]);
    return {
      rows: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
      count,
      page: input.page,
      status: input.status ?? null,
    };
  });
}
export async function readAdminOrder(
  sessionId: string,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(orderIdentitySchema, raw);
  return commerceTransaction(database, async (tx) => {
    await assertTransactionAdmin(tx, sessionId, "orders.read");
    const row = await tx.order.findUnique({
      where: { id: input.id },
      include: detailInclude,
    });
    if (!row) throw new CommerceError("Order not found.", 404);
    const payment = await tx.payment.findUnique({
      where: { orderId: row.id },
      select: { settlementReference: true, settledAt: true },
    });
    return {
      ...orderDetailDto(row),
      settlement: payment?.settlementReference
        ? {
            reference: payment.settlementReference,
            recordedAt: payment.settledAt!.toISOString(),
          }
        : null,
    };
  });
}

export function getOrderServices() {
  const database = getDatabase(),
    configuration = getShoppingConfiguration(),
    pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  return {
    async handle(request: Request) {
      const response = (value: unknown, status = 200) =>
        Response.json(value, { status, headers: shoppingPrivateHeaders });
      const url = new URL(request.url),
        action = url.pathname.slice("/api/orders/".length);
      if (
        !url.pathname.startsWith("/api/orders/") ||
        url.search ||
        request.method !== "POST" ||
        !["read", "lookup", "list", "cancel", "claim", "claimable"].includes(
          action,
        )
      )
        return response({ ok: false, error: "Not found." }, 404);
      let address: string;
      try {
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
            scope: action === "lookup" ? "order-lookup-ip" : "order-read-ip",
            identifier: address,
            limit: action === "lookup" ? 20 : 120,
            windowMs: 900000,
          },
          pepper,
        );
        const authority = await resolveOrderAuthority(
            request.headers,
            database,
          ),
          body = await readBoundedJson(request, 4096);
        if (["claim", "claimable"].includes(action)) {
          if (authority.kind !== "customer")
            throw new CommerceError("Sign in to claim a guest order.", 401);
          if (action === "claimable") {
            parseCommerce(z.strictObject({}), body);
            return response({
              ok: true,
              claims: await guestClaimCandidates(
                authority.owner,
                readOrderToken(request.headers),
                database,
              ),
            });
          }
          const result = await claimGuestOrder(
            authority.owner,
            readOrderToken(request.headers),
            body,
            database,
          );
          return response({
            ok: true,
            order: await readOrder(authority, { id: result.id }, database),
          });
        }
        if (action === "cancel") {
          const parsed = parseCommerce(
            orderIdentitySchema.extend({
              version: z.number().int().nonnegative(),
              requestId: z.uuid(),
            }),
            body,
          );
          await reserveRateLimit(
            database,
            {
              scope: "order-cancel-owner",
              identifier:
                authority.kind === "customer"
                  ? authority.owner.userId
                  : authority.kind === "guest"
                    ? authority.tokenDigest
                    : "none",
              limit: 20,
              windowMs: 900000,
            },
            pepper,
          );
          await transitionOrder(
            authority,
            { ...parsed, status: "cancelled" },
            database,
          );
          return response({
            ok: true,
            order: await readOrder(authority, { id: parsed.id }, database),
          });
        }
        if (action === "list")
          return response({
            ok: true,
            list: await listCustomerOrders(authority, body, database),
          });
        const order =
          action === "read"
            ? await readOrder(authority, body, database)
            : await lookupOrder(authority, body, pepper, database);
        return response({ ok: true, order });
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
            { ok: false, error: "Check the order details and try again." },
            400,
          );
        return response(
          { ok: false, error: "Order details are temporarily unavailable." },
          503,
        );
      }
    },
  };
}

export async function readAccountIdentity(
  owner: CustomerOwner,
  database: DatabaseClient = getDatabase(),
) {
  return commerceTransaction(database, async (tx) => {
    await assertOwner(tx, owner);
    const user = await tx.user.findUniqueOrThrow({
      where: { id: owner.userId },
      select: { name: true, email: true, createdAt: true },
    });
    return { ...user, createdAt: user.createdAt.toISOString() };
  });
}
export async function readAccountOverview(
  owner: CustomerOwner,
  database: DatabaseClient = getDatabase(),
) {
  const authority = { kind: "customer" as const, owner };
  const [identity, orders, shopping, addresses] = await Promise.all([
    readAccountIdentity(owner, database),
    listCustomerOrders(authority, {}, database),
    shoppingView(database, owner),
    listAddresses(owner, database),
  ]);
  return {
    identity,
    totalOrders: orders.count,
    favoriteCount: shopping.favorites.length,
    cartUnits: shopping.units,
    recentOrders: orders.rows.slice(0, 5),
    defaultAddress: addresses.find((address) => address.isDefault) ?? null,
  };
}
