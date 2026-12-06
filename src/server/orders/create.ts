import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "../../generated/prisma/client";
import type { DatabaseClient } from "../db/client";
import { getPublishedProductsByIds } from "../catalog/public";
import { readPublishedPolicy } from "../commerce/settings";
import { readPublishedDeliveryArea } from "../delivery/public";
import {
  CommerceError,
  commerceTransaction,
  parseCommerce,
} from "../commerce/policy";
import {
  checkoutInputSchema,
  checkoutPlaceSchema,
  type CheckoutInput,
} from "../checkout/schemas";
import {
  assertOwner,
  activeWhere,
  claimCart,
  type ShoppingOwner,
} from "../shopping/owner";
import { price } from "../pricing";
import { orderDigest } from "../checkout/cookies";
import { keyedDigest, equalDigest } from "../security/crypto";
import { ensureGuestOrderSession, recoverGuestOrderSession } from "./guest";
import { postInventoryMovement } from "../inventory/transactions";
import { queueOrderNotification } from "../notifications/outbox";

export function checkoutOwnerDigest(owner: ShoppingOwner) {
  return orderDigest(
    "owner",
    owner.kind === "customer"
      ? `customer:${owner.userId}`
      : `guest:${owner.hash}`,
  );
}
/** This internal result contains snapshots; HTTP responses explicitly select their public quote fields. */
export async function calculateCheckout(
  transaction: Prisma.TransactionClient,
  owner: ShoppingOwner,
  input: CheckoutInput,
  pepper: Uint8Array,
  issuedAt: number,
) {
  await assertOwner(transaction, owner);
  const cart = await transaction.cart.findFirst({
    where: activeWhere(owner),
    include: {
      items: {
        orderBy: [{ variantId: "asc" }],
        include: { variant: { select: { productId: true } } },
      },
    },
  });
  if (!cart || cart.version !== input.cartVersion || !cart.items.length)
    throw new CommerceError(
      "Your cart changed. Review it before checking out.",
      409,
    );
  const [policy, area, products, publications] = await Promise.all([
    readPublishedPolicy(transaction),
    readPublishedDeliveryArea(input.address.areaId, transaction),
    getPublishedProductsByIds(
      [...new Set(cart.items.map((item) => item.variant.productId))],
      transaction,
    ),
    transaction.product.findMany({
      where: { id: { in: cart.items.map((item) => item.variant.productId) } },
      select: { id: true, publishedSnapshotId: true },
      orderBy: { id: "asc" },
    }),
  ]);
  if (!policy?.legalCurrent)
    throw new CommerceError(
      "Checkout is unavailable while shop policies are being reviewed.",
      409,
    );
  if (!area.data.codAvailable)
    throw new CommerceError(
      "Cash on delivery is unavailable in this area.",
      409,
    );
  const lines = cart.items.map((item) => {
    const product = products.find(
      (value) => value.id === item.variant.productId,
    );
    const variant = product?.variants.find(
      (value) => value.id === item.variantId,
    );
    if (!product || !variant)
      throw new CommerceError(
        "An item is no longer available. Review your cart.",
        409,
      );
    const image =
      product.images.find(
        (value) => value.variantId === variant.id && value.isPrimary,
      ) ??
      product.images.find(
        (value) => value.variantId === null && value.isPrimary,
      ) ??
      null;
    return { product, variant, image, quantity: item.quantity };
  });
  let totals: ReturnType<typeof checkoutPrice>;
  try {
    totals = checkoutPrice();
  } catch {
    throw new CommerceError(
      "Review current item availability and quantities in your cart.",
      409,
    );
  }
  function checkoutPrice() {
    return price({
      kind: "checkout",
      lines: lines.map(({ variant, quantity }) => ({
        variantId: variant.id,
        quantity,
        unitPricePoisha: variant.effectivePricePoisha,
        observedPricePoisha: null,
        stock: variant.stock,
        availability: variant.availability,
      })),
      deliveryPoisha: area.data.feePoisha,
      vatMode: policy!.data.vatMode,
      deliveryVatMode: policy!.data.deliveryVatMode,
      vatRateBps: policy!.data.vatRateBps,
    });
  }
  const high =
    policy.data.codHighValueThresholdPoisha !== null &&
    totals.totalPoisha >= policy.data.codHighValueThresholdPoisha;
  if (high && policy.data.codHighValueRule === "decline")
    throw new CommerceError(
      "Cash on delivery is unavailable for this order value. Contact the shop before ordering.",
      409,
    );
  const contact = { ...input.contact };
  if (owner.kind === "customer") {
    const user = await transaction.user.findUniqueOrThrow({
      where: { id: owner.userId },
      select: { email: true },
    });
    if (!user.email)
      throw new CommerceError("Sign in again to check out.", 401);
    contact.email = user.email.toLowerCase();
  }
  const canonical = { ...input, contact };
  const fingerprint = {
    owner: checkoutOwnerDigest(owner),
    cartId: cart.id,
    input: canonical,
    issuedAt,
    policy: policy.revisionId,
    zone: area.revisionId,
    areaId: area.id,
    publications,
    totals,
    lines: lines.map(({ product, variant, image, quantity }) => ({
      title: product.title,
      variantId: variant.id,
      sku: variant.sku,
      edition: variant.edition,
      format: variant.format,
      color: variant.color,
      size: variant.size,
      image,
      quantity,
    })),
  };
  const quoteDigest = keyedDigest(
    `commerce:quote:v1:${JSON.stringify(fingerprint)}`,
    pepper,
  );
  return {
    cart,
    policy,
    area,
    lines,
    totals,
    canonical,
    quoteDigest,
    issuedAt,
    high,
  };
}

export async function quoteCheckout(
  database: DatabaseClient,
  owner: ShoppingOwner,
  raw: unknown,
  pepper: Uint8Array,
) {
  const input = parseCommerce(checkoutInputSchema, raw);
  const result = await commerceTransaction(database, (tx) =>
    calculateCheckout(tx, owner, input, pepper, Date.now()),
  );
  return {
    quoteDigest: result.quoteDigest,
    quoteIssuedAt: result.issuedAt,
    totals: result.totals,
    lines: result.lines.map(({ product, variant, quantity }) => ({
      variantId: variant.id,
      title: product.title,
      label:
        [variant.edition, variant.format, variant.color, variant.size]
          .filter(Boolean)
          .join(" · ") || variant.sku,
      quantity,
    })),
    delivery: {
      name: result.area.data.name,
      minDays: result.area.data.minDays,
      maxDays: result.area.data.maxDays,
    },
    vatMode: result.policy.data.vatMode,
    deliveryVatMode: result.policy.data.deliveryVatMode,
    vatRateBps: result.policy.data.vatRateBps,
    terms: {
      title: result.policy.terms.data.title,
      slug: result.policy.terms.data.slug,
    },
    returns: {
      title: result.policy.returns.data.title,
      slug: result.policy.returns.data.slug,
    },
  };
}

export async function createCodOrder(
  database: DatabaseClient,
  owner: ShoppingOwner,
  raw: unknown,
  pepper: Uint8Array,
  guestToken: string | null,
) {
  const placement = parseCommerce(checkoutPlaceSchema, raw),
    input = checkoutInputSchema.parse({
      cartVersion: placement.cartVersion,
      contact: placement.contact,
      address: placement.address,
      paymentMethod: placement.paymentMethod,
      acceptPolicies: placement.acceptPolicies,
    });
  const ownerDigest = checkoutOwnerDigest(owner),
    inputDigest = orderDigest("input", JSON.stringify(input));
  return commerceTransaction(database, async (transaction) => {
    await assertOwner(transaction, owner);
    const prior = await transaction.checkoutReceipt.findUnique({
      where: { requestId: placement.requestId },
      include: { order: { select: { id: true, userId: true } } },
    });
    if (prior) {
      if (
        prior.ownerDigest !== ownerDigest ||
        prior.inputDigest !== inputDigest ||
        prior.quoteDigest !== placement.quoteDigest
      )
        throw new CommerceError(
          "This order request does not match its original checkout.",
          409,
        );
      const original = await transaction.cart.findFirst({
        where: { id: prior.cartId, ...activeWhere(owner) },
        select: { id: true },
      });
      if (
        !original ||
        (owner.kind === "customer" && prior.userId !== owner.userId) ||
        (owner.kind === "guest" && prior.order.userId !== null)
      )
        throw new CommerceError(
          "This order is unavailable in your current session.",
          403,
        );
      const guest = prior.guestSessionId
        ? await recoverGuestOrderSession(
            transaction,
            prior.guestSessionId,
            guestToken,
          )
        : null;
      return { orderId: prior.orderId, duplicate: true, guest };
    }
    if (
      Date.now() - placement.quoteIssuedAt > 300000 ||
      placement.quoteIssuedAt > Date.now() + 5000
    )
      throw new CommerceError(
        "Your quote expired. Review a fresh total before placing the order.",
        409,
      );
    const phoneDigest = keyedDigest(
      `commerce:phone:v1:${input.contact.phone}`,
      pepper,
    );
    // Static ORM SQL with bound digest. Same phone is serialized before cart/variant writes.
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneDigest},0))`;
    const quote = await calculateCheckout(
      transaction,
      owner,
      input,
      pepper,
      placement.quoteIssuedAt,
    );
    if (!equalDigest(placement.quoteDigest, quote.quoteDigest))
      throw new CommerceError(
        "Prices or delivery rules changed. Review a fresh total before placing the order.",
        409,
      );
    const open = await transaction.order.count({
      where: {
        phoneDigest,
        status: { in: ["pending", "confirmed", "packed", "shipped"] },
      },
    });
    if (open >= quote.policy.data.codOpenOrderLimit)
      throw new CommerceError(
        "An existing COD order needs to be completed before another can be placed for this phone.",
        409,
      );
    const previous = await transaction.order.count({
      where: { phoneDigest, status: "delivered" },
    });
    await claimCart(transaction, owner, quote.cart.id, input.cartVersion);
    const guest =
      owner.kind === "guest"
        ? await ensureGuestOrderSession(transaction, guestToken)
        : null;
    const numbers = await transaction.$queryRaw<
      { value: bigint }[]
    >`SELECT nextval('goody_verse.orders_number_seq') AS value`;
    const serial =
      BigInt(quote.policy.data.firstOrderNumber) + numbers[0].value - 1n;
    if (serial > BigInt(Number.MAX_SAFE_INTEGER))
      throw new CommerceError(
        "Order numbering needs administrator review.",
        409,
      );
    const { lines: pricedLines, units: unusedUnits, ...totals } = quote.totals;
    void unusedUnits;
    const order = await transaction.order.create({
      data: {
        number: `GV-${serial}`,
        userId: owner.kind === "customer" ? owner.userId : null,
        guestSessionId: guest?.session.id ?? null,
        phoneDigest,
        contactSnapshot: quote.canonical.contact,
        addressSnapshot: {
          ...input.address,
          division: quote.area.division,
          district: quote.area.district,
          area: quote.area.area,
        },
        zoneSnapshot: quote.area.data,
        policySnapshot: quote.policy.data,
        termsSnapshot: quote.policy.terms.data,
        returnsSnapshot: quote.policy.returns.data,
        policyRevisionId: quote.policy.revisionId,
        zoneRevisionId: quote.area.revisionId,
        areaId: quote.area.id,
        ...totals,
        requiresPhoneConfirmation:
          previous === 0 ||
          (quote.high && quote.policy.data.codHighValueRule === "call"),
      },
    });
    const actor = {
      actorKind: owner.kind,
      actorId: owner.kind === "customer" ? owner.userId : null,
      guestSessionId: guest?.session.id ?? null,
    };
    for (let index = 0; index < quote.lines.length; index++) {
      const { product, variant, image } = quote.lines[index];
      await transaction.orderItem.create({
        data: {
          orderId: order.id,
          title: product.title,
          sku: variant.sku,
          edition: variant.edition,
          format: variant.format,
          color: variant.color,
          size: variant.size,
          imageMediaId: image?.mediaAssetId ?? null,
          ...(image ? { imageSnapshot: image } : {}),
          ...pricedLines[index],
        },
      });
      await postInventoryMovement(transaction, {
        ...actor,
        variantId: variant.id,
        orderId: order.id,
        delta: -pricedLines[index].quantity,
        reason: "sale",
        note: "Stock reserved for COD order.",
        submissionKey: randomUUID(),
      });
    }
    await transaction.payment.create({
      data: { orderId: order.id, amountPoisha: totals.totalPoisha },
    });
    const event = await transaction.orderEvent.create({
      data: {
        ...actor,
        orderId: order.id,
        key: `${order.id}:created`,
        kind: "created",
        data: { version: 0 },
      },
    });
    await queueOrderNotification(transaction, {
      orderId: order.id,
      eventId: event.id,
      template: "order_received",
    });
    await transaction.checkoutReceipt.create({
      data: {
        requestId: placement.requestId,
        cartId: quote.cart.id,
        userId: owner.kind === "customer" ? owner.userId : null,
        guestSessionId: guest?.session.id ?? null,
        ownerDigest,
        inputDigest,
        quoteDigest: quote.quoteDigest,
        orderId: order.id,
      },
    });
    // Only this acting cart's purchased rows; receipt, parent, favorites and history stay intact.
    await transaction.cartItem.deleteMany({
      where: {
        cartId: quote.cart.id,
        id: { in: quote.cart.items.map((item) => item.id) },
      },
    });
    return { orderId: order.id, duplicate: false, guest };
  });
}
