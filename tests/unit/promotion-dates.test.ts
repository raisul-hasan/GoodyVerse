import { describe, expect, it } from "vitest";
import {
  parseBangladeshDateTime,
  bangladeshDateTimeInput,
} from "../../src/lib/datetime";
describe("Bangladesh offer dates", () => {
  it("converts wall time independently of the machine timezone and handles midnight", () => {
    expect(parseBangladeshDateTime("2026-12-07T00:00").toISOString()).toBe(
      "2026-12-06T18:00:00.000Z",
    );
    expect(bangladeshDateTimeInput(new Date("2026-12-07T17:59:00Z"))).toBe(
      "2026-12-07T23:59",
    );
    expect(
      bangladeshDateTimeInput(parseBangladeshDateTime("2028-02-29T12:31")),
    ).toBe("2028-02-29T12:31");
  });
  it.each([
    "",
    "2027-02-29T12:00",
    "2026-04-31T12:00",
    "2026-00-01T12:00",
    "2026-12-07T24:00",
    "2026-12-07T12:60",
    "2026-12-07T12:00Z",
  ])("rejects malformed or rolled dates: %s", (value) => {
    expect(() => parseBangladeshDateTime(value)).toThrow();
  });
});
