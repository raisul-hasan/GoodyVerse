import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createFixture, database } from "./setup";

describe("second-factor database identity boundaries", () => {
  it("rejects assurance assigned to a different session owner", async () => {
    const fixture = await createFixture();
    const other = await database.user.create({
      data: {
        name: "Integration other identity",
        email: `${randomUUID()}@test.invalid`,
      },
    });
    const session = await database.session.create({
      data: {
        userId: fixture.actor.id,
        token: `integration-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 600_000),
      },
    });
    await expect(
      database.adminSessionAssurance.create({
        data: {
          userId: other.id,
          sessionId: session.id,
          verifiedAt: new Date(),
          expiresAt: new Date(Date.now() + 60_000),
          securityVersion: 0,
        },
      }),
    ).rejects.toThrow();
  });
  it("requires assurance to expire within its session and preserves valid ownership", async () => {
    const { actor } = await createFixture();
    const session = await database.session.create({
      data: {
        userId: actor.id,
        token: `integration-${randomUUID()}`,
        expiresAt: new Date(Date.now() + 120_000),
      },
    });
    await expect(
      database.adminSessionAssurance.create({
        data: {
          userId: actor.id,
          sessionId: session.id,
          verifiedAt: new Date(),
          expiresAt: new Date(Date.now() + 600_000),
          securityVersion: 0,
        },
      }),
    ).rejects.toThrow();
    const assurance = await database.adminSessionAssurance.create({
      data: {
        userId: actor.id,
        sessionId: session.id,
        verifiedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
        securityVersion: 0,
      },
    });
    expect(assurance.userId).toBe(actor.id);
  });
  it("enforces normalized email uniqueness at the database boundary", async () => {
    const id = randomUUID();
    await database.user.create({
      data: { name: "Integration case check", email: `${id}@test.invalid` },
    });
    await expect(
      database.user.create({
        data: {
          name: "Integration duplicate check",
          email: `${id}@TEST.INVALID`,
        },
      }),
    ).rejects.toThrow();
  });
});
