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
