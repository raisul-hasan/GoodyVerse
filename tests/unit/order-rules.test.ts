import { describe, it, expect } from "vitest";
import { canTransitionOrder } from "../../src/server/orders/schemas";
describe("one order transition policy", () => {
  const statuses = [
    "pending",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
  ];
  const allowed = new Set([
    "pending:confirmed",
    "pending:cancelled",
    "confirmed:packed",
    "confirmed:cancelled",
    "packed:shipped",
    "packed:cancelled",
    "shipped:delivered",
  ]);
  it("allows exactly the planned administrator transitions", () => {
    for (const current of statuses)
      for (const next of statuses)
        expect(canTransitionOrder(current, next, "admin")).toBe(
          allowed.has(`${current}:${next}`),
        );
  });
  it("allows buyers to cancel only pending and confirmed orders", () => {
    for (const kind of ["guest", "customer"] as const)
      for (const current of statuses)
        for (const next of statuses)
          expect(canTransitionOrder(current, next, kind)).toBe(
            next === "cancelled" && ["pending", "confirmed"].includes(current),
          );
  });
});
