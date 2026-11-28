/** PostgreSQL integer ceiling, not a merchant pricing or order limit. */
export const MAX_POISHA = 2_147_483_647;

export function assertPoisha(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_POISHA) {
    throw new RangeError("Enter a valid amount within the supported range.");
  }
}

/** Parse decimal form text exactly. Never round or multiply a money float. */
export function parseTakaToPoisha(input: string): number {
  const text = input.trim();
  if (text.length > 32 || !/^\d+(?:\.\d{1,2})?$/.test(text)) {
    throw new RangeError("Enter an amount with up to two decimal places.");
  }
  const [whole, fraction = ""] = text.split(".");
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (amount > BigInt(MAX_POISHA)) {
    throw new RangeError("Enter a valid amount within the supported range.");
  }
  return Number(amount);
}

/** Display an already determined price; this does not calculate a selling price. */
export function formatMoney(poisha: number): string {
  assertPoisha(poisha);
  const amount = BigInt(poisha);
  const taka = (amount / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `Tk ${taka}.${(amount % 100n).toString().padStart(2, "0")}`;
}
