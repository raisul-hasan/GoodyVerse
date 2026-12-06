import "server-only";
import { z } from "zod";
import { getDatabase, type DatabaseClient, type Prisma } from "../db/client";
import {
  CommerceError,
  commerceTransaction,
  parseCommerce,
  maxCustomerAddresses,
} from "../commerce/policy";
import { assertOwner, type CustomerOwner } from "../shopping/owner";
import { resolveOrderAuthority } from "../orders/access";
import { readPublishedDeliveryArea } from "../delivery/public";
import {
  saveAddressSchema,
  addressOperationSchema,
  addressDtoSchema,
} from "./schemas";
import { getShoppingConfiguration } from "../config/env";
import {
  assertSameOrigin,
  readBoundedJson,
  verifiedClientAddress,
} from "../security/origin";
import { reserveRateLimit, RateLimitError } from "../security/rate-limit";
import { shoppingPrivateHeaders } from "../shopping/service";
import { ShoppingError } from "../shopping/policy";

async function ownerLock(tx: Prisma.TransactionClient, owner: CustomerOwner) {
  await assertOwner(tx, owner);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${owner.userId},1))`;
}
export async function listAddresses(
  owner: CustomerOwner,
  database: DatabaseClient = getDatabase(),
) {
  return commerceTransaction(database, async (tx) => {
    await assertOwner(tx, owner);
    const rows = await tx.customerAddress.findMany({
      where: { userId: owner.userId, archivedAt: null },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: maxCustomerAddresses,
      include: {
        area: {
          include: {
            zone: {
              select: {
                status: true,
                publishedRevisionId: true,
                publishedAt: true,
              },
            },
          },
        },
      },
    });
    return rows.map((row) =>
      addressDtoSchema.parse({
        id: row.id,
        version: row.version,
        label: row.label,
        recipientName: row.recipientName,
        phone: row.phone,
        addressLine: row.addressLine,
        postalCode: row.postalCode ?? "",
        areaId: row.areaId,
        isDefault: row.isDefault,
        division: row.area.division,
        district: row.area.district,
        area: row.area.area,
        available:
          row.area.isActive &&
          row.area.zone.status === "published" &&
          row.area.revisionId === row.area.zone.publishedRevisionId &&
          !!row.area.zone.publishedAt &&
          row.area.zone.publishedAt.getTime() <= Date.now(),
      }),
    );
  });
}
export async function saveAddress(
  owner: CustomerOwner,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(saveAddressSchema, raw);
  return commerceTransaction(database, async (tx) => {
    await ownerLock(tx, owner);
    const existing = input.id
      ? await tx.customerAddress.findFirst({
          where: { id: input.id, userId: owner.userId, archivedAt: null },
        })
      : null;
    if (input.id && !existing)
      throw new CommerceError("This saved address is unavailable.", 404);
    if (
      (existing && existing.version !== input.version) ||
      (!existing && input.version !== 0)
    )
      throw new CommerceError(
        "This address changed. Reload its latest details.",
        409,
      );
    await readPublishedDeliveryArea(input.areaId, tx);
    if (
      !existing &&
      (await tx.customerAddress.count({
        where: { userId: owner.userId, archivedAt: null },
      })) >= maxCustomerAddresses
    )
      throw new CommerceError(
        "Archive an address before saving another. You can keep up to 20 active addresses.",
        409,
      );
    if (input.isDefault)
      await tx.customerAddress.updateMany({
        where: {
          userId: owner.userId,
          archivedAt: null,
          isDefault: true,
          ...(existing ? { id: { not: existing.id } } : {}),
        },
        data: { isDefault: false, version: { increment: 1 } },
      });
    const { id: unusedId, version: unusedVersion, ...fields } = input;
    void unusedId;
    void unusedVersion;
    const data = { ...fields, postalCode: fields.postalCode || null };
    const saved = existing
      ? await tx.customerAddress.update({
          where: { id: existing.id },
          data: { ...data, version: { increment: 1 } },
        })
      : await tx.customerAddress.create({
          data: { ...data, userId: owner.userId },
        });
    await tx.auditLog.create({
      data: {
        actorId: owner.userId,
        action: existing
          ? "customer.address.updated"
          : "customer.address.created",
        entity: "customer_address",
        entityId: saved.id,
        after: { version: saved.version },
      },
    });
    return { id: saved.id, version: saved.version };
  });
}
export async function changeAddress(
  owner: CustomerOwner,
  raw: unknown,
  database: DatabaseClient = getDatabase(),
) {
  const input = parseCommerce(addressOperationSchema, raw);
  return commerceTransaction(database, async (tx) => {
    await ownerLock(tx, owner);
    const row = await tx.customerAddress.findFirst({
      where: { id: input.id, userId: owner.userId, archivedAt: null },
    });
    if (!row)
      throw new CommerceError("This saved address is unavailable.", 404);
    if (row.version !== input.version)
      throw new CommerceError(
        "This address changed. Reload its latest details.",
        409,
      );
    if (input.operation === "default") {
      await readPublishedDeliveryArea(row.areaId, tx);
      await tx.customerAddress.updateMany({
        where: {
          userId: owner.userId,
          archivedAt: null,
          isDefault: true,
          id: { not: row.id },
        },
        data: { isDefault: false, version: { increment: 1 } },
      });
    }
    await tx.customerAddress.update({
      where: { id: row.id },
      data: {
        version: { increment: 1 },
        isDefault: input.operation === "default",
        ...(input.operation === "archive" ? { archivedAt: new Date() } : {}),
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: owner.userId,
        action:
          input.operation === "default"
            ? "customer.address.default"
            : "customer.address.archived",
        entity: "customer_address",
        entityId: row.id,
        after: { version: row.version + 1 },
      },
    });
    return { id: row.id, version: row.version + 1 };
  });
}
export function getAddressServices() {
  const database = getDatabase(),
    configuration = getShoppingConfiguration(),
    pepper = Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64");
  return {
    async handle(request: Request) {
      const response = (value: unknown, status = 200) =>
        Response.json(value, { status, headers: shoppingPrivateHeaders });
      const url = new URL(request.url),
        action = url.pathname.slice("/api/addresses/".length);
      if (
        !url.pathname.startsWith("/api/addresses/") ||
        url.search ||
        request.method !== "POST" ||
        !["list", "save", "change"].includes(action)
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
            scope: "address-ip",
            identifier: address,
            limit: 120,
            windowMs: 900000,
          },
          pepper,
        );
        const authority = await resolveOrderAuthority(
          request.headers,
          database,
        );
        if (authority.kind !== "customer")
          throw new CommerceError("Sign in to manage your addresses.", 401);
        await reserveRateLimit(
          database,
          {
            scope: "address-owner",
            identifier: authority.owner.userId,
            limit: 60,
            windowMs: 900000,
          },
          pepper,
        );
        const body = await readBoundedJson(request, 8192);
        if (action === "save")
          await saveAddress(authority.owner, body, database);
        else if (action === "change")
          await changeAddress(authority.owner, body, database);
        else parseCommerce(z.strictObject({}), body);
        return response({
          ok: true,
          addresses: await listAddresses(authority.owner, database),
        });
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
            { ok: false, error: "Check the address fields and try again." },
            400,
          );
        return response(
          { ok: false, error: "Saved addresses are temporarily unavailable." },
          503,
        );
      }
    },
  };
}
