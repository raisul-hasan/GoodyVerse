import { formatMoney } from "@/lib/money";
export function Price({
  effectivePricePoisha,
  originalPricePoisha,
  discountPercent = 0,
}: {
  effectivePricePoisha: number;
  originalPricePoisha: number | null;
  discountPercent?: number;
}) {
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
    </span>
  );
}
