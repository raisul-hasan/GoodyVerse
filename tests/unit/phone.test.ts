import { describe, it, expect } from "vitest";
import { normalizeBangladeshPhone } from "../../src/lib/phone";
describe("Bangladesh delivery phone normalization", () => {
  it.each([
    "01712345678",
    "+8801712345678",
    "8801712345678",
    "+880 (1712) 345-678",
  ])("normalizes %s to the same COD identity", (value) => {
    expect(normalizeBangladeshPhone(value)).toBe("01712345678");
  });
  it.each([
    "",
    "1712345678",
    "001712345678",
    "+441712345678",
    "017123456789",
    "0171234abc8",
  ])("rejects malformed phone %s", (value) => {
    expect(() => normalizeBangladeshPhone(value)).toThrow();
  });
});
