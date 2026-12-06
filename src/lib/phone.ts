/** Canonical local digits bind delivery contacts and phone-based COD limits. */
export function normalizeBangladeshPhone(input: string): string {
  const compact = input.trim().replace(/[ ()-]/g, "");
  const local = compact.startsWith("+880")
    ? "0" + compact.slice(4)
    : compact.startsWith("880")
      ? "0" + compact.slice(3)
      : compact;
  if (!/^01[0-9]{9}$/.test(local))
    throw new RangeError(
      "Enter an 11-digit phone starting with 01, or its +880 form.",
    );
  return local;
}
