import { randomUUID, randomBytes, randomInt } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { DatabaseClient } from "../../src/server/db/client";
import { saveCmsDraft } from "../../src/server/cms/admin";
import { setCmsPublication } from "../../src/server/cms/publication";
import {
  getCommerceEditor,
  saveCommercePolicy,
  publishCommercePolicy,
} from "../../src/server/commerce/settings";
import {
  policySchema,
  type CommercePolicyData,
} from "../../src/server/commerce/schemas";
import {
  saveDeliveryZone,
  publishDeliveryZone,
} from "../../src/server/delivery/admin";
import type { DeliveryZoneData } from "../../src/server/delivery/schemas";
import { shoppingProductFixture } from "./shopping";
import { mutateCart } from "../../src/server/shopping/cart";
import { tokenHash } from "../../src/server/shopping/cookies";
import type { ShoppingOwner } from "../../src/server/shopping/owner";
import type { CheckoutInput } from "../../src/server/checkout/schemas";
export async function assertCommerceTestDatabase(database: DatabaseClient) {
  if (
    process.env.APP_ENV !== "local" ||
    process.env.TEST_STORAGE_MODE !== "fake"
  )
    throw new Error("Commerce fixtures require the isolated test runtime.");
  if (process.env.CI !== "true") {
    const path = ".local/test-postgres/owner.json";
    if (!existsSync(path))
      throw new Error("Commerce test ownership marker missing.");
    const marker = JSON.parse(readFileSync(path, "utf8")) as Record<
      string,
      unknown
    >;
    if (
      marker.workspace !== resolve(".") ||
      marker.project !== "nsbxedrbzdqikjowbusp" ||
      marker.port !== 55433
    )
      throw new Error("Commerce test ownership mismatch.");
  }
  const [identity] = await database.$queryRaw<
    { database: string; role: string }[]
  >`SELECT current_database() AS database,current_user AS role`;
  if (
    identity?.database !== "goody_verse_catalog_test" ||
    identity.role !== "goody_verse_runtime"
  )
    throw new Error("Commerce fixtures refuse this database.");
}
export async function commerceLegalFixture(
  database: DatabaseClient,
  sessionId: string,
) {
  await assertCommerceTestDatabase(database);
  const ids: string[] = [];
  for (const kind of ["terms", "returns"]) {
    const saved = await saveCmsDraft(
      sessionId,
      {
        kind: "page",
        version: 0,
        title: "Commerce " + kind + " fixture",
        slug: "commerce-" + kind + "-" + randomUUID(),
        body: [
          {
            type: "paragraph",
            text: "Isolated technical policy fixture; no merchant policy is seeded.",
          },
        ],
        seoTitle: null,
        seoDescription: null,
      },
      database,
    );
    await setCmsPublication(
      sessionId,
      { ...saved, operation: "publish" },
      database,
    );
    ids.push(saved.id);
  }
  return { termsPageId: ids[0], returnsPageId: ids[1] };
}
/** Explicit test values only, entered through the same guarded services as the UI. */
export async function commercePolicyFixture(
  database: DatabaseClient,
  sessionId: string,
  patch: Partial<CommercePolicyData> = {},
) {
  const legal = await commerceLegalFixture(database, sessionId);
  const current = await getCommerceEditor(sessionId, database);
  const first = await database.order.findFirst({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { policySnapshot: true },
  });
  const data: CommercePolicyData = {
    firstOrderNumber: first
      ? policySchema.parse(first.policySnapshot).firstOrderNumber
      : 1000,
    vatMode: "none",
    vatRateBps: 0,
    deliveryVatMode: "none",
    codOpenOrderLimit: 10,
    codHighValueRule: "none",
    codHighValueThresholdPoisha: null,
    manualConfirmationReady: true,
    ...legal,
    ...patch,
  };
  const saved = await saveCommercePolicy(
    sessionId,
    { version: current.version, data },
    database,
  );
  await publishCommercePolicy(
    sessionId,
    { version: saved.version, operation: "publish" },
    database,
  );
  return { data, ...saved };
}
export async function commerceZoneFixture(
  database: DatabaseClient,
  sessionId: string,
  patch: Partial<DeliveryZoneData> = {},
) {
  await assertCommerceTestDatabase(database);
  const run = randomUUID();
  const data: DeliveryZoneData = {
    name: "Commerce delivery fixture " + run,
    feePoisha: 6000,
    minDays: 1,
    maxDays: 3,
    codAvailable: true,
    areas: [
      {
        division: "Fixture division " + run,
        district: "Fixture district",
        area: "Fixture area",
      },
    ],
    ...patch,
  };
  const saved = await saveDeliveryZone(
    sessionId,
    { version: 0, data },
    database,
  );
  await publishDeliveryZone(
    sessionId,
    { ...saved, operation: "publish" },
    database,
  );
  return { data, ...saved };
}

export async function commerceCheckoutFixture(
  database: DatabaseClient,
  options: {
    stock?: number;
    quantity?: number;
    owner?: ShoppingOwner;
    phone?: string;
    policy?: Partial<CommercePolicyData>;
  } = {},
) {
  await assertCommerceTestDatabase(database);
  const product = await shoppingProductFixture(database, {
    stock: options.stock ?? 10,
  });
  await commercePolicyFixture(database, product.session.id, options.policy);
  const zone = await commerceZoneFixture(database, product.session.id);
  const area = await database.deliveryArea.findFirstOrThrow({
    where: { zoneId: zone.id, isActive: true },
  });
  const token = randomBytes(32).toString("base64url");
  const owner: ShoppingOwner = options.owner ?? {
    kind: "guest",
    token,
    hash: tokenHash("guest", token),
    fresh: false,
  };
  await mutateCart(database, owner, "add", {
    requestId: randomUUID(),
    expectedVersion: 0,
    variantId: product.draft.variants[0].id,
    quantity: options.quantity ?? 1,
  });
  const input: CheckoutInput = {
    cartVersion: 1,
    contact: {
      name: "Checkout technical fixture",
      phone:
        options.phone ?? "017" + String(randomInt(100000000)).padStart(8, "0"),
      email: "",
    },
    address: {
      addressLine: "Isolated test address only",
      postalCode: "",
      areaId: area.id,
    },
    paymentMethod: "cod",
    acceptPolicies: true,
  };
  return { product, zone, area, owner, input, pepper: randomBytes(32) };
}
