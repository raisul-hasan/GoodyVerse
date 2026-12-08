import { randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  parseShoppingConfiguration,
  parseEnvironment,
} from "../../src/server/config/env-schema";
import {
  addSchema,
  favoriteSchema,
  updateSchema,
} from "../../src/server/shopping/schemas";
import {
  newShoppingToken,
  tokenHash,
  shoppingCookie,
  readGuestToken,
} from "../../src/server/shopping/cookies";
import { shoppingCookieName } from "../../src/server/shopping/policy";
import { ShoppingError } from "../../src/server/shopping/policy";
import { retryShoppingWrite } from "../../src/server/shopping/owner";
describe("shopping trust boundaries", () => {
  const adapterFailure = (kind = "TransactionWriteConflict") =>
    Object.assign(new Error("Isolated adapter failure", { cause: { kind } }), {
      name: "DriverAdapterError",
    });
  it("recovers from raw rolled-back adapter conflicts within the existing budget", async () => {
    let attempts = 0;
    await expect(
      retryShoppingWrite(async () => {
        if (++attempts < 3) throw adapterFailure();
        return "committed once";
      }),
    ).resolves.toBe("committed once");
    expect(attempts).toBe(3);
  });
  it("shares one attempt budget across mapped and raw transaction conflicts", async () => {
    let attempts = 0;
    await expect(
      retryShoppingWrite(async () => {
        attempts++;
        if (attempts === 1)
          throw Object.assign(new Error("Mapped rollback"), { code: "P2034" });
        if (attempts === 2) throw adapterFailure();
        return "committed once";
      }),
    ).resolves.toBe("committed once");
    expect(attempts).toBe(3);
  });
  it("propagates repeated raw conflicts after exactly three attempts", async () => {
    let attempts = 0;
    const failure = adapterFailure();
    await expect(
      retryShoppingWrite(async () => {
        attempts++;
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(attempts).toBe(3);
  });
  it.each([
    ["authority denial", new ShoppingError("Sign in again.", 401)],
    ["version conflict", new ShoppingError("Review the changed cart.", 409)],
    ["validation", new Error("Invalid fixture input")],
    [
      "transaction timeout",
      Object.assign(new Error("Expired"), { code: "P2028" }),
    ],
    ["other adapter failure", adapterFailure("ForeignKeyConstraintViolation")],
    [
      "ordinary error with a conflict-shaped cause",
      new Error("Other failure", {
        cause: { kind: "TransactionWriteConflict" },
      }),
    ],
  ])("does not retry %s", async (_label, failure) => {
    let attempts = 0;
    await expect(
      retryShoppingWrite(async () => {
        attempts++;
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(attempts).toBe(1);
  });
  it("retries only bounded rolled-back conflicts and never repeats an authority denial", async () => {
    let attempts = 0;
    const result = await retryShoppingWrite(async () => {
      attempts++;
      if (attempts < 3)
        throw Object.assign(new Error("Rolled-back fixture conflict"), {
          code: "P2034",
        });
      return "committed";
    });
    expect(result).toBe("committed");
    expect(attempts).toBe(3);
    attempts = 0;
    await expect(
      retryShoppingWrite(async () => {
        attempts++;
        throw new ShoppingError("Sign in again.", 401);
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(attempts).toBe(1);
    attempts = 0;
    await expect(
      retryShoppingWrite(async () => {
        attempts++;
        throw Object.assign(
          new Error("Repeated rolled-back fixture conflict"),
          { code: "P2034" },
        );
      }),
    ).rejects.toMatchObject({ code: "P2034" });
    expect(attempts).toBe(3);
  });
  it("defaults disabled and requires owned local HTTPS configuration", () => {
    expect(parseEnvironment({}).SHOPPING_ENABLED).toBe("false");
    const valid = {
      APP_ENV: "local",
      SHOPPING_ENABLED: "true",
      BETTER_AUTH_URL: "https://127.0.0.1:3000",
      RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
    };
    expect(parseShoppingConfiguration(valid).APP_ENV).toBe("local");
    for (const patch of [
      { APP_ENV: "production" },
      { APP_ENV: "staging" },
      { SHOPPING_ENABLED: "false" },
      { BETTER_AUTH_URL: "https://external.invalid" },
    ])
      expect(() =>
        parseShoppingConfiguration({ ...valid, ...patch }),
      ).toThrow();
  });
  it("stores purpose-specific digests and issues only secure host cookies", () => {
    const token = newShoppingToken();
    expect(token.length).toBe(43);
    expect(tokenHash("guest", token).includes(token)).toBe(false);
    expect(tokenHash("guest", token) === tokenHash("share", token)).toBe(false);
    const cookie = shoppingCookie(token);
    expect(
      /HttpOnly; Secure; SameSite=Lax/.test(cookie) &&
        !cookie.includes("Domain="),
    ).toBe(true);
    expect(
      readGuestToken(new Headers({ cookie: cookie.split(";")[0] })) === token,
    ).toBe(true);
    expect(
      readGuestToken(new Headers({ cookie: `${shoppingCookieName}=invalid` })),
    ).toBeNull();
  });
  it("refuses forged owners, prices, stock and malformed mutations", () => {
    const input = {
      requestId: randomUUID(),
      expectedVersion: 0,
      variantId: randomUUID(),
      quantity: 1,
    };
    for (const extra of [
      { userId: randomUUID() },
      { cartId: randomUUID() },
      { pricePoisha: 1 },
      { stock: 999 },
    ])
      expect(addSchema.safeParse({ ...input, ...extra }).success).toBe(false);
    for (const quantity of [0, -1, 1.5, 11])
      expect(addSchema.safeParse({ ...input, quantity }).success).toBe(false);
    expect(
      favoriteSchema.safeParse({
        expectedVersion: 0,
        productId: randomUUID(),
        role: "admin",
      }).success,
    ).toBe(false);
    expect(
      updateSchema.safeParse({
        requestId: input.requestId,
        expectedVersion: 0,
        items: [
          { variantId: input.variantId, quantity: 1 },
          { variantId: input.variantId, quantity: 2 },
        ],
      }).success,
    ).toBe(false);
  });
});
