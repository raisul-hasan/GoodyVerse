import { randomBytes, randomUUID } from "node:crypto";
import type { DatabaseClient } from "../../src/server/db/client";
import { encryptSecret, keyedDigest } from "../../src/server/security/crypto";
import {
  createProductDraft,
  getProductDraft,
  saveProductDraft,
} from "../../src/server/catalog/admin";
import { publishProduct } from "../../src/server/catalog/publication";
import {
  saveTaxonomyDraft,
  setTaxonomyPublication,
} from "../../src/server/catalog/taxonomy";
import { uploadMedia } from "../../src/server/media/service";
import { adjustInventory } from "../../src/server/inventory/service";
import { fixtureCover } from "./media";
import { parseShoppingConfiguration } from "../../src/server/config/env-schema";
import { createShoppingServices } from "../../src/server/shopping/service";
import { customerCookieName } from "../../src/server/customer-auth/policy";
import type { CustomerOwner } from "../../src/server/shopping/owner";

/** Use the existing file-backed isolated browser adapter in both worker and app. */
export async function shoppingBrowserProductFixture(
  options: Parameters<typeof shoppingProductFixture>[1] = {},
) {
  const { browserTestDatabase } = await import("./accounts");
  const database = browserTestDatabase(); // Verifies loopback database and workspace ownership first.
  Object.assign(process.env, {
    APP_BUILD_TARGET: "check",
    BETTER_AUTH_URL: "https://127.0.0.1:3100",
    NEXT_PUBLIC_BASE_URL: "https://127.0.0.1:3100",
  });
  return shoppingProductFixture(database, options);
}

/** Isolated domain fixtures use the real guarded save/upload/publish/ledger services. */
export async function shoppingProductFixture(
  database: DatabaseClient,
  options: {
    variants?: number;
    availability?: "in_stock" | "pre_order" | "out_of_stock";
    stock?: number;
  } = {},
) {
  if (
    process.env.APP_ENV !== "local" ||
    process.env.TEST_STORAGE_MODE !== "fake"
  )
    throw new Error("Shopping fixtures require the isolated test runtime.");
  const run = randomUUID();
  const actor = await database.user.create({
    data: {
      name: "Shopping fixture administrator",
      email: `${run}@test.invalid`,
      role: "admin",
      twoFactorEnabled: true,
    },
  });
  const session = await database.session.create({
    data: {
      userId: actor.id,
      token: randomBytes(32).toString("base64url"),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  await database.adminTwoFactor.create({
    data: {
      userId: actor.id,
      enrollmentExpiresAt: new Date(Date.now() + 600_000),
      encryptedSecret: encryptSecret(
        "test-only-factor",
        randomBytes(32),
        `admin-totp:${actor.id}`,
      ),
      verifiedAt: new Date(),
    },
  });
  await database.adminSessionAssurance.create({
    data: {
      userId: actor.id,
      sessionId: session.id,
      securityVersion: 0,
      verifiedAt: new Date(),
      expiresAt: new Date(Date.now() + 600_000),
    },
  });
  const category = await saveTaxonomyDraft(
    session.id,
    {
      kind: "category",
      version: 0,
      name: "Shopping fixture " + run,
      slug: "shopping-category-" + run,
      description: [],
      type: "stationery",
      parentId: null,
      imageMediaId: null,
      sortOrder: 0,
    },
    database,
  );
  await setTaxonomyPublication(
    session.id,
    { kind: "category", ...category, operation: "publish" },
    database,
  );
  const media = await uploadMedia(
    session.id,
    {
      bytes: await fixtureCover(1),
      declaredType: "image/png",
      metadata: {
        alt: "Technical shopping fixture cover",
        caption: "",
        focalX: 50,
        focalY: 50,
      },
    },
    { database },
  );
  const created = await createProductDraft(
    session.id,
    { type: "stationery" },
    database,
  );
  const initial = await getProductDraft(session.id, created.id, database);
  const {
    schema: schemaVersion,
    media: sourceMedia,
    ...fields
  } = initial.draft;
  void schemaVersion;
  void sourceMedia;
  const input = {
    ...fields,
    version: initial.version,
    title: "Shopping fixture " + run,
    slug: "shopping-item-" + run,
    summary: "Isolated shopping workflow fixture",
    description: [
      {
        type: "paragraph" as const,
        text: "Technical content created only in the isolated database.",
      },
    ],
    categoryIds: [category.id],
    variants: Array.from({ length: options.variants ?? 1 }, (_, index) => ({
      sku: `SHOP-${run}-${index}`,
      edition: null,
      format: null,
      color: "Option " + (index + 1),
      size: null,
      availability: options.availability ?? "in_stock",
      weightGrams: null,
      lowStockThreshold: null,
      isActive: true,
      price: "239.99",
      compareAtPrice: "300",
    })),
    images: [{ mediaAssetId: media.id, variantId: null, isPrimary: true }],
  };
  const saved = await saveProductDraft(session.id, input, database);
  const draft = await getProductDraft(session.id, created.id, database);
  if ((options.stock ?? 20) > 0)
    for (const variant of draft.draft.variants)
      await adjustInventory(
        session.id,
        {
          variantId: variant.id,
          submissionKey: randomUUID(),
          delta: options.stock ?? 20,
          reason: "restock",
          note: "Opening isolated shopping fixture stock",
        },
        database,
      );
  const published = await publishProduct(session.id, saved, database);
  return { ...published, run, actor, session, input, draft: draft.draft };
}
export async function shoppingCustomerFixture(
  database: DatabaseClient,
): Promise<CustomerOwner> {
  const user = await database.user.create({
    data: {
      name: "Shopping customer fixture",
      email: `${randomUUID()}@test.invalid`,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });
  const session = await database.session.create({
    data: {
      userId: user.id,
      token: randomBytes(32).toString("base64url"),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  return {
    kind: "customer",
    userId: user.id,
    sessionId: session.id,
    securityVersion: 0,
  };
}
export function shoppingApiFixture(
  database: DatabaseClient,
  customer?: CustomerOwner,
) {
  const configuration = parseShoppingConfiguration({
    APP_ENV: "local",
    SHOPPING_ENABLED: "true",
    BETTER_AUTH_URL: "https://127.0.0.1:3000",
    RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
  });
  const services = createShoppingServices(
    database,
    configuration,
    async () => customer ?? null,
  );
  let cookie = customer
    ? `${customerCookieName}=isolated-resolver-fixture`
    : "";
  return {
    configuration,
    services,
    get cookie() {
      return cookie;
    },
    set cookie(value: string) {
      cookie = value;
    },
    async request(
      action: string,
      body: unknown = {},
      origin = configuration.BETTER_AUTH_URL,
      overrides?: HeadersInit,
    ) {
      const address = "127.0.0.1",
        time = String(Date.now()),
        nonce = randomUUID();
      const headers = new Headers({
        origin,
        "content-type": "application/json",
        cookie,
        "x-goody-verse-client-ip": address,
        "x-goody-verse-client-time": time,
        "x-goody-verse-client-nonce": nonce,
        "x-goody-verse-client-proof": keyedDigest(
          `proxy-ip:v1:${address}:${time}:${nonce}`,
          Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64"),
        ),
      });
      new Headers(overrides).forEach((value, key) => headers.set(key, value));
      const response = await services.handle(
        new Request(`${configuration.BETTER_AUTH_URL}/api/shopping/${action}`, {
          method: action === "state" ? "GET" : "POST",
          headers,
          ...(action === "state" ? {} : { body: JSON.stringify(body) }),
        }),
      );
      const changed = response.headers.getSetCookie();
      if (changed.length)
        cookie = [
          cookie
            .split(";")
            .map((entry) => entry.trim())
            .filter((entry) => entry.startsWith(customerCookieName + "="))
            .join("; "),
          ...changed.map((entry) => entry.split(";")[0]),
        ]
          .filter(Boolean)
          .join("; ");
      return response;
    },
  };
}
