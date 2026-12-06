import { describe, it, expect } from "vitest";
import {
  zoneDraftSchema,
  zoneSchema,
  areaIdentity,
} from "../../src/server/delivery/schemas";
const area = {
  division: "Dhaka",
  district: "Dhaka",
  area: "Example test area",
};
const valid = {
  name: "Technical fixture",
  feePoisha: 0,
  minDays: 0,
  maxDays: 1,
  codAvailable: true,
  areas: [area],
};
describe("published delivery data", () => {
  it("distinguishes partial saved drafts from complete published fees/days/COD", () => {
    const draft = {
      ...valid,
      feePoisha: null,
      minDays: null,
      maxDays: null,
      codAvailable: null,
      areas: [],
    };
    expect(zoneDraftSchema.safeParse(draft).success).toBe(true);
    expect(zoneSchema.safeParse(draft).success).toBe(false);
    expect(zoneSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects duplicate normalized areas and reversed day ranges", () => {
    expect(areaIdentity(area)).toBe(
      areaIdentity({ ...area, division: " DHAKA " }),
    );
    expect(
      zoneSchema.safeParse({
        ...valid,
        areas: [area, { ...area, division: " DHAKA " }],
      }).success,
    ).toBe(false);
    expect(
      zoneSchema.safeParse({ ...valid, minDays: 3, maxDays: 1 }).success,
    ).toBe(false);
  });
  it("rejects price tampering shapes and unsafe/unbounded metadata", () => {
    expect(zoneSchema.safeParse({ ...valid, feePoisha: 0.1 }).success).toBe(
      false,
    );
    expect(zoneSchema.safeParse({ ...valid, feePoisha: -1 }).success).toBe(
      false,
    );
    expect(
      zoneSchema.safeParse({ ...valid, areas: [{ ...area, area: "\u0000" }] })
        .success,
    ).toBe(false);
    expect(zoneSchema.safeParse({ ...valid, role: "admin" }).success).toBe(
      false,
    );
  });
});
