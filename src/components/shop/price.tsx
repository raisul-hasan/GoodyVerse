"use client";
import { formatMoney } from "@/lib/money";
import { useShopping } from "./shopping-provider";
export function Price({
  effectivePricePoisha,
  originalPricePoisha,
  discountPercent = 0,
}: {
  effectivePricePoisha: number;
  originalPricePoisha: number | null;
  discountPercent?: number;
}) {
  const shopping = useShopping();
  return (
    <span className="price-display">
      <span className="current-price">
        {formatMoney(effectivePricePoisha)} BDT
      </span>
      {originalPricePoisha !== null && (
        <del className="muted">{formatMoney(originalPricePoisha)}</del>
      )}
      {discountPercent > 0 && (
        <span className="price-badge">{discountPercent}% off</span>
      )}
      {shopping?.vatNotice && (
        <span className="form-hint price-tax-note">{shopping.vatNotice}</span>
      )}
    </span>
  );
}
