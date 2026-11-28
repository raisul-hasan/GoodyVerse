import { describe, expect, it } from "vitest";
import {
  assertPoisha,
  formatMoney,
  MAX_POISHA,
  parseTakaToPoisha,
} from "../../src/lib/money";

describe("exact poisha form conversion", () => {
  it.each([
    ["0", 0],
    ["0.01", 1],
    ["12.5", 1_250],
    [" 1234.50 ", 123_450],
    ["0001.09", 109],
    ["21474836.47", MAX_POISHA],
  ])("parses %s without floating-point money arithmetic", (input, expected) => {
    expect(parseTakaToPoisha(input)).toBe(expected);
  });

  it.each([
    "",
    " ",
    "-1",
    "+1",
    "1e3",
    "NaN",
    "Infinity",
    "1,234.50",
    "0.001",
    "1.",
    ".25",
    "1/2",
    "21474836.48",
    "9".repeat(100_000),
  ])("rejects malformed, imprecise or overflowing input", (input) => {
    expect(() => parseTakaToPoisha(input)).toThrow(RangeError);
  });
});

describe("money display boundary", () => {
  it.each([
    [0, "Tk 0.00"],
    [1, "Tk 0.01"],
    [109, "Tk 1.09"],
    [123_450, "Tk 1,234.50"],
    [MAX_POISHA, "Tk 21,474,836.47"],
  ])("formats integer %i", (amount, expected) => {
    expect(formatMoney(amount)).toBe(expected);
  });

  it.each([-1, 1.01, NaN, Infinity, MAX_POISHA + 1])(
    "rejects invalid persisted amounts",
    (amount) => {
      expect(() => assertPoisha(amount)).toThrow(RangeError);
      expect(() => formatMoney(amount)).toThrow(RangeError);
    },
  );
});
