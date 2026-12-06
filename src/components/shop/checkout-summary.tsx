import Link from "next/link";
import type { CheckoutQuote } from "@/server/checkout/client";
import { formatMoney } from "@/lib/money";
export function CheckoutSummary({ quote }: { quote: CheckoutQuote }) {
  return (
    <aside className="panel form-stack" aria-label="Final order review">
      <h2>Review your order</h2>
      <ul className="form-stack">
        {quote.lines.map((line, index) => (
          <li key={line.variantId}>
            <strong>{line.title}</strong>
            <p>
              {line.label} · Quantity {line.quantity}
            </p>
            <p>{formatMoney(quote.totals.lines[index].totalPoisha)}</p>
          </li>
        ))}
      </ul>
      <dl className="product-specifications">
        <div>
          <dt>Items subtotal</dt>
          <dd>{formatMoney(quote.totals.subtotalPoisha)}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          <dd>{formatMoney(quote.totals.deliveryPoisha)}</dd>
        </div>
        {quote.totals.vatPoisha > 0 && (
          <div>
            <dt>
              VAT{" "}
              {quote.totals.addedVatPoisha === 0
                ? "included"
                : "(included and added, as configured)"}
            </dt>
            <dd>{formatMoney(quote.totals.vatPoisha)}</dd>
          </div>
        )}
        {quote.totals.addedVatPoisha > 0 && (
          <div>
            <dt>VAT added to listed amounts</dt>
            <dd>{formatMoney(quote.totals.addedVatPoisha)}</dd>
          </div>
        )}
        <div>
          <dt>
            <strong>Total due on delivery</strong>
          </dt>
          <dd>
            <strong>{formatMoney(quote.totals.totalPoisha)}</strong>
          </dd>
        </div>
      </dl>
      <p>
        {quote.delivery.name} · Expected {quote.delivery.minDays}–
        {quote.delivery.maxDays} days.
      </p>
      <p>
        No payment is taken online. First-time COD orders require a confirmation
        call before packing.
      </p>
      <div className="button-row">
        {quote.terms.slug && (
          <Link
            href={`/${quote.terms.slug}`}
            prefetch={false}
            target="_blank"
            rel="noopener noreferrer"
          >
            {quote.terms.title} (opens a new tab)
          </Link>
        )}
        {quote.returns.slug && (
          <Link
            href={`/${quote.returns.slug}`}
            prefetch={false}
            target="_blank"
            rel="noopener noreferrer"
          >
            {quote.returns.title} (opens a new tab)
          </Link>
        )}
      </div>
    </aside>
  );
}
