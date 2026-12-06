/** Presentation/input conversion only; pricing owns all payable amounts. */
export function takaInput(value: number | null): string {
  if (value === null) return "";
  const amount = BigInt(value);
  return (
    (amount / 100n).toString() +
    "." +
    (amount % 100n).toString().padStart(2, "0")
  );
}
export function percentInput(value: number | null): string {
  return takaInput(value);
}
