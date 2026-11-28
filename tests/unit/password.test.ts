import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../../src/server/auth/password";

describe("admin password protection", () => {
  it("uses salted Argon2id and rejects wrong passwords or malformed hashes", async () => {
    const password = "Unit test password only—never an account";
    const first = await hashPassword(password);
    const second = await hashPassword(password);
    expect(first).toMatch(/^\$argon2id\$/);
    expect(first).not.toBe(second);
    expect(await verifyPassword({ hash: first, password })).toBe(true);
    expect(
      await verifyPassword({
        hash: first,
        password: "different test password",
      }),
    ).toBe(false);
    expect(await verifyPassword({ hash: "corrupt", password })).toBe(false);
    expect(await verifyPassword({ hash: first, password: "short" })).toBe(
      false,
    );
  });
  it("rejects passwords outside the approved bounds", async () => {
    await expect(hashPassword("short")).rejects.toThrow();
    await expect(hashPassword("x".repeat(129))).rejects.toThrow();
  });
});
