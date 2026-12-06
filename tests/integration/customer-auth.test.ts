import { randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { database } from "./setup";
import {
  shoppingProductFixture,
  shoppingApiFixture,
} from "../helpers/shopping";
import { shoppingCookieName } from "../../src/server/shopping/policy";
import { orderGuestCookieName } from "../../src/server/commerce/policy";
import { parseCustomerConfiguration } from "../../src/server/config/env-schema";
import { createCustomerServices } from "../../src/server/customer-auth/service";
import { readCustomerSession } from "../../src/server/customer-auth/session";
import {
  consumeCustomerProof,
  sendCustomerProof,
  proofIdentifier,
} from "../../src/server/customer-auth/tokens";
import { keyedDigest } from "../../src/server/security/crypto";
import { hashPassword, verifyPassword } from "../../src/server/auth/password";
import type { AuthMail } from "../../src/server/email/types";
import {
  customerSessionSeconds,
  customerBrowserSessionSeconds,
} from "../../src/server/customer-auth/policy";

function fixture(failDelivery = false, withShopping = false) {
  const configuration = parseCustomerConfiguration({
    APP_ENV: "local",
    CUSTOMER_AUTH_ENABLED: "true",
    AUTH_EMAIL_MODE: "preview",
    BETTER_AUTH_URL: "https://127.0.0.1:3000",
    CUSTOMER_AUTH_SECRET: randomBytes(32).toString("base64"),
    AUTH_EMAIL_PREVIEW_KEY: randomBytes(32).toString("base64"),
    RATE_LIMIT_PEPPER: randomBytes(32).toString("base64"),
  });
  const messages: AuthMail[] = [];
  const email = {
    async send(message: AuthMail) {
      if (failDelivery) throw new Error("Simulated local delivery failure.");
      messages.push(message);
    },
  };
  const services = createCustomerServices(
    database,
    configuration,
    email,
    withShopping,
  );
  const input = {
    name: "Customer integration fixture",
    email: `${randomUUID()}@test.invalid`,
    password: randomBytes(24).toString("base64url"),
  };
  const request = async (
    action: string,
    data: unknown = {},
    cookie?: string,
    origin = configuration.BETTER_AUTH_URL,
  ) => {
    const time = String(Date.now());
    const nonce = randomUUID();
    const address = "127.0.0.1";
    return services.handle(
      new Request(
        `${configuration.BETTER_AUTH_URL}/api/customer-auth/${action}`,
        {
          method: "POST",
          headers: {
            origin,
            "content-type": "application/json",
            ...(cookie ? { cookie } : {}),
            "x-goody-verse-client-ip": address,
            "x-goody-verse-client-time": time,
            "x-goody-verse-client-nonce": nonce,
            "x-goody-verse-client-proof": keyedDigest(
              `proxy-ip:v1:${address}:${time}:${nonce}`,
              Buffer.from(configuration.RATE_LIMIT_PEPPER, "base64"),
            ),
          },
          body: JSON.stringify(data),
        },
      ),
    );
  };
  const token = (purpose: "verify" | "reset") =>
    new URL(
      messages.filter((message) => message.purpose === purpose).at(-1)!.link,
    ).hash.slice(1);
  return { services, configuration, messages, email, input, request, token };
}
const cookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
async function verifiedFixture(withShopping = false) {
  const f = fixture(false, withShopping);
  expect((await f.request("register", f.input)).status).toBe(200);
  expect(f.messages.length).toBe(1);
  await consumeCustomerProof(
    database,
    f.configuration,
    "verify",
    f.token("verify"),
  );
  const user = await database.user.findUniqueOrThrow({
    where: { email: f.input.email },
  });
  return { ...f, user };
}
describe("customer accounts database and provider boundaries", () => {
  it("merges the real guest cart only after verified sign-in and detaches it on customer logout", async () => {
    const product = await shoppingProductFixture(database);
    const guest = shoppingApiFixture(database);
    expect(
      (
        await guest.request("add", {
          requestId: randomUUID(),
          expectedVersion: 0,
          variantId: product.draft.variants[0].id,
        })
      ).status,
    ).toBe(200);
    const f = await verifiedFixture(true);
    const response = await f.request(
      "sign-in",
      { email: f.input.email, password: f.input.password },
      guest.cookie,
    );
    expect(response.status).toBe(200);
    const cart = await database.cart.findUniqueOrThrow({
      where: { userId: f.user.id },
      include: { items: true },
    });
    expect(cart.items.length).toBe(1);
    expect(
      response.headers
        .getSetCookie()
        .some(
          (value) =>
            value.startsWith(shoppingCookieName + "=;") &&
            value.includes("Max-Age=0"),
        ),
    ).toBe(true);
    const logout = await f.request("sign-out", {}, cookies(response));
    expect(logout.status).toBe(200);
    expect(
      logout.headers
        .getSetCookie()
        .some(
          (value) =>
            value.startsWith(orderGuestCookieName + "=;") &&
            value.includes("Max-Age=0"),
        ),
    ).toBe(true);
    expect(
      logout.headers
        .getSetCookie()
        .some(
          (value) =>
            value.startsWith(shoppingCookieName + "=;") &&
            value.includes("Max-Age=0"),
        ),
    ).toBe(true);
    expect(await database.cartItem.count({ where: { cartId: cart.id } })).toBe(
      1,
    );
    expect(await database.session.count({ where: { userId: f.user.id } })).toBe(
      0,
    );
  });
  it("registers only customers, requires real proof, isolates cookies and uses fixed lifetimes", async () => {
    const f = fixture();
    expect(
      (await f.request("register", { ...f.input, role: "admin" })).status,
    ).toBe(400);
    const registered = await f.request("register", f.input);
    expect(registered.status).toBe(200);
    expect(Object.keys(await registered.json())).toEqual(["ok", "message"]);
    expect(registered.headers.has("set-cookie")).toBe(false);
    const user = await database.user.findUniqueOrThrow({
      where: { email: f.input.email },
    });
    expect(user.role).toBe("customer");
    expect(user.emailVerified).toBe(false);
    const duplicate = await f.request("register", {
      ...f.input,
      email: f.input.email.toUpperCase(),
      name: "Must not replace the existing customer",
    });
    expect(duplicate.status).toBe(200);
    expect(Object.keys(await duplicate.json())).toEqual(["ok", "message"]);
    expect(await database.user.count({ where: { email: f.input.email } })).toBe(
      1,
    );
    expect(
      (await database.user.findUniqueOrThrow({ where: { id: user.id } })).name,
    ).toBe(f.input.name);
    expect(f.messages.length).toBe(1);
    expect(
      (
        await f.request("sign-in", {
          email: f.input.email,
          password: f.input.password,
        })
      ).status,
    ).toBe(401);
    await consumeCustomerProof(
      database,
      f.configuration,
      "verify",
      f.token("verify"),
    );
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "verify",
        f.token("verify"),
      ),
    ).rejects.toThrow("already used");
    for (const rememberMe of [false, true]) {
      const response = await f.request("sign-in", {
        email: f.input.email,
        password: f.input.password,
        rememberMe,
      });
      expect(response.status).toBe(200);
      expect(Object.keys(await response.json())).toEqual(["ok", "next"]);
      const session = await readCustomerSession(
        new Headers({ cookie: cookies(response) }),
        f.services,
      );
      expect(session?.user.role).toBe("customer");
      expect(session!.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(
        (rememberMe ? customerSessionSeconds : customerBrowserSessionSeconds) *
          1000,
      );
      const wire = response.headers
        .getSetCookie()
        .find((cookie) =>
          cookie.startsWith("__Secure-goody-verse-customer.session_token="),
        )!;
      expect(
        wire.includes("HttpOnly") &&
          wire.includes("Secure") &&
          wire.includes("SameSite=Lax"),
      ).toBe(true);
      expect(/Max-Age=/i.test(wire)).toBe(rememberMe);
      await database.user.update({
        where: { id: user.id },
        data: { status: "blocked" },
      });
      expect(
        await readCustomerSession(
          new Headers({ cookie: cookies(response) }),
          f.services,
        ),
      ).toBeNull();
      await database.user.update({
        where: { id: user.id },
        data: { status: "active" },
      });
    }
  });
  it("allows exactly one concurrent reset and atomically revokes previous sessions", async () => {
    const f = await verifiedFixture();
    for (let i = 0; i < 2; i++)
      expect(
        (
          await f.request("sign-in", {
            email: f.input.email,
            password: f.input.password,
          })
        ).status,
      ).toBe(200);
    expect(await database.session.count({ where: { userId: f.user.id } })).toBe(
      2,
    );
    await sendCustomerProof(
      database,
      f.configuration,
      f.email,
      f.input.email,
      "reset",
    );
    const password = randomBytes(24).toString("base64url");
    const results = await Promise.allSettled([
      consumeCustomerProof(
        database,
        f.configuration,
        "reset",
        f.token("reset"),
        password,
      ),
      consumeCustomerProof(
        database,
        f.configuration,
        "reset",
        f.token("reset"),
        password,
      ),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(await database.session.count({ where: { userId: f.user.id } })).toBe(
      0,
    );
    expect(
      (
        await f.request("sign-in", {
          email: f.input.email,
          password: f.input.password,
        })
      ).status,
    ).toBe(401);
    expect(
      (await f.request("sign-in", { email: f.input.email, password })).status,
    ).toBe(200);
    const credential = await database.account.findFirstOrThrow({
      where: { userId: f.user.id, providerId: "credential" },
    });
    expect(await verifyPassword({ hash: credential.password!, password })).toBe(
      true,
    );
    expect(
      await database.auditLog.count({
        where: { actorId: f.user.id, action: "customer.password.reset" },
      }),
    ).toBe(1);
  });
  it("never recovers privileged identities and gives uniform request replies", async () => {
    const f = fixture();
    const empty = await (
      await f.request("request-reset", { email: f.input.email })
    ).json();
    for (const role of ["admin", "staff"] as const) {
      const email = `${randomUUID()}@test.invalid`;
      const password = randomBytes(24).toString("base64url");
      const user = await database.user.create({
        data: {
          name: "Privileged test fixture",
          email,
          role,
          emailVerified: true,
          emailVerifiedAt: new Date(),
        },
      });
      const account = await database.account.create({
        data: {
          userId: user.id,
          accountId: user.id,
          providerId: "credential",
          password: await hashPassword(password),
        },
      });
      expect(
        await (await f.request("request-reset", { email })).json(),
      ).toEqual(empty);
      expect((await f.request("register", { ...f.input, email })).status).toBe(
        200,
      );
      expect((await f.request("sign-in", { email, password })).status).toBe(
        401,
      );
      expect(await database.session.count({ where: { userId: user.id } })).toBe(
        0,
      );
      const stored = await database.account.findUniqueOrThrow({
        where: { id: account.id },
      });
      expect(stored.password === account.password).toBe(true);
    }
    expect(f.messages.length).toBe(0);
  });
  it("rejects changed role/status/email/version, expiry, wrong purpose and duplicate proof records", async () => {
    for (const change of [
      { role: "admin" as const },
      { status: "blocked" as const },
      { status: "deleted" as const },
      { email: `${randomUUID()}@test.invalid` },
      { securityVersion: 7 },
    ]) {
      const f = fixture();
      await f.request("register", f.input);
      const user = await database.user.findUniqueOrThrow({
        where: { email: f.input.email },
      });
      await database.user.update({ where: { id: user.id }, data: change });
      await expect(
        consumeCustomerProof(
          database,
          f.configuration,
          "verify",
          f.token("verify"),
        ),
      ).rejects.toThrow();
      expect(
        (await database.user.findUniqueOrThrow({ where: { id: user.id } }))
          .emailVerified,
      ).toBe(false);
    }
    const f = fixture();
    await f.request("register", f.input);
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "reset",
        f.token("verify"),
        f.input.password,
      ),
    ).rejects.toThrow();
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "verify",
        f.token("verify"),
        undefined,
        new Date(Date.now() + 3_700_000),
      ),
    ).rejects.toThrow();
    const record = await database.verification.findFirstOrThrow({
      where: {
        identifier: proofIdentifier(
          "verify",
          f.token("verify"),
          f.configuration,
        ),
      },
    });
    expect(
      record.identifier.includes(f.token("verify")) ||
        record.value.includes(f.token("verify")),
    ).toBe(false);
    await database.verification.create({
      data: {
        identifier: record.identifier,
        value: record.value,
        expiresAt: record.expiresAt,
      },
    });
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "verify",
        f.token("verify"),
      ),
    ).rejects.toThrow();
    const user = await database.user.findUniqueOrThrow({
      where: { email: f.input.email },
    });
    expect(user.emailVerified).toBe(false);
    expect(user.securityVersion).toBe(0);
  });
  it("does not reset credentials or revoke sessions after identity authority changes", async () => {
    for (const change of [
      { role: "admin" as const },
      { role: "staff" as const },
      { status: "blocked" as const },
      { status: "deleted" as const },
      { email: `${randomUUID()}@test.invalid` },
      { securityVersion: 9 },
    ]) {
      const f = await verifiedFixture();
      expect(
        (
          await f.request("sign-in", {
            email: f.input.email,
            password: f.input.password,
          })
        ).status,
      ).toBe(200);
      await sendCustomerProof(
        database,
        f.configuration,
        f.email,
        f.input.email,
        "reset",
      );
      const credential = await database.account.findFirstOrThrow({
        where: { userId: f.user.id, providerId: "credential" },
      });
      await database.user.update({ where: { id: f.user.id }, data: change });
      await expect(
        consumeCustomerProof(
          database,
          f.configuration,
          "reset",
          f.token("reset"),
          randomBytes(24).toString("base64url"),
        ),
      ).rejects.toThrow();
      expect(
        (
          await database.account.findUniqueOrThrow({
            where: { id: credential.id },
          })
        ).password === credential.password,
      ).toBe(true);
      expect(
        await database.session.count({ where: { userId: f.user.id } }),
      ).toBe(1);
      expect(
        await database.auditLog.count({
          where: { actorId: f.user.id, action: "customer.password.reset" },
        }),
      ).toBe(0);
    }
  });
  it("rejects malformed or different-user metadata and never verifies through password recovery", async () => {
    const f = fixture();
    await f.request("register", f.input);
    const user = await database.user.findUniqueOrThrow({
      where: { email: f.input.email },
    });
    await sendCustomerProof(
      database,
      f.configuration,
      f.email,
      f.input.email,
      "reset",
    );
    const identifier = proofIdentifier(
      "reset",
      f.token("reset"),
      f.configuration,
    );
    const record = await database.verification.findFirstOrThrow({
      where: { identifier },
    });
    await database.verification.update({
      where: { id: record.id },
      data: { value: "invalid metadata" },
    });
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "reset",
        f.token("reset"),
        f.input.password,
      ),
    ).rejects.toThrow();
    const other = await verifiedFixture();
    const metadata = JSON.parse(record.value) as Record<string, unknown>;
    await database.verification.update({
      where: { id: record.id },
      data: { value: JSON.stringify({ ...metadata, userId: other.user.id }) },
    });
    await expect(
      consumeCustomerProof(
        database,
        f.configuration,
        "reset",
        f.token("reset"),
        f.input.password,
      ),
    ).rejects.toThrow();
    await database.verification.update({
      where: { id: record.id },
      data: { value: record.value },
    });
    await consumeCustomerProof(
      database,
      f.configuration,
      "reset",
      f.token("reset"),
      f.input.password,
    );
    const current = await database.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    expect(current.emailVerified).toBe(false);
    expect(current.emailVerifiedAt).toBeNull();
    expect(
      (
        await f.request("sign-in", {
          email: f.input.email,
          password: f.input.password,
        })
      ).status,
    ).toBe(401);
  });
  it("keeps registration generic and unverified when preview delivery fails", async () => {
    const f = fixture(true);
    const registered = await f.request("register", f.input);
    expect(registered.status).toBe(200);
    expect(Object.keys(await registered.json())).toEqual(["ok", "message"]);
    expect(registered.headers.has("set-cookie")).toBe(false);
    const current = await database.user.findUniqueOrThrow({
      where: { email: f.input.email },
    });
    expect(current.emailVerified).toBe(false);
    expect(current.emailVerifiedAt).toBeNull();
    expect(f.messages.length).toBe(0);
    expect(
      (
        await f.request("sign-in", {
          email: f.input.email,
          password: f.input.password,
        })
      ).status,
    ).toBe(401);
    expect(
      await database.session.count({ where: { userId: current.id } }),
    ).toBe(0);
  });
  it("enforces real origin, limits, honeypot and allowlisted endpoints", async () => {
    const f = fixture();
    expect(
      (
        await f.request(
          "register",
          f.input,
          undefined,
          "https://untrusted.invalid",
        )
      ).status,
    ).toBe(403);
    expect((await f.request("sign-up/email", f.input)).status).toBe(404);
    expect(
      (await f.request("register", { ...f.input, website: "bot" })).status,
    ).toBe(200);
    expect(await database.user.count({ where: { email: f.input.email } })).toBe(
      0,
    );
    expect(
      (await f.request("request-verification", { email: f.input.email }))
        .status,
    ).toBe(200);
    expect(
      (await f.request("request-verification", { email: f.input.email }))
        .status,
    ).toBe(429);
    const token = randomBytes(32).toString("base64url");
    for (let i = 0; i < 10; i++)
      expect((await f.request("verify-email", { token })).status).toBe(400);
    const limited = await f.request("verify-email", { token });
    expect(limited.status).toBe(429);
    expect(limited.headers.has("retry-after")).toBe(true);
  });
});
