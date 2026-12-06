"use client";
import { useRef, useState } from "react";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { commerceRequest } from "@/server/checkout/client";
import { orderReplySchema } from "@/server/orders/schemas";
import { formatMoney } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/dates";
import type { readOrder } from "@/server/orders/read";
export type OrderDetail = Awaited<ReturnType<typeof readOrder>>;
export function OrderDetailView({
  order: initial,
  allowCancel = false,
}: {
  order: OrderDetail;
  allowCancel?: boolean;
}) {
  const [order, setOrder] = useState(initial),
    [open, setOpen] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null),
    request = useRef<{ id: string; version: number; requestId: string } | null>(
      null,
    );
  async function cancel() {
    setPending(true);
    setError("");
    request.current ??= {
      id: order.id,
      version: order.version,
      requestId: crypto.randomUUID(),
    };
    try {
      const reply = await commerceRequest(
        "/api/orders/cancel",
        request.current,
        orderReplySchema,
      );
      setOrder(reply.order);
      setOpen(false);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="form-stack">
      {allowCancel && ["pending", "confirmed"].includes(order.status) && (
        <div>
          <Button ref={trigger} variant="outline" onClick={() => setOpen(true)}>
            Cancel order
          </Button>
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
        title="Cancel this order?"
        returnFocusRef={trigger}
      >
        <p>
          The order will be cancelled and its reserved stock returned. This
          cannot be undone.
        </p>
        {error && <p role="alert">{error}</p>}
        <Button
          loading={pending}
          variant="destructive"
          onClick={() => void cancel()}
        >
          Confirm cancellation
        </Button>
      </Dialog>
      <header>
        <p className="eyebrow">Order {order.number}</p>
        <h2>Your order details</h2>
        <p>
          {formatDhakaDateTime(new Date(order.createdAt))} · Status:{" "}
          {order.status.replaceAll("_", " ")}
        </p>
      </header>
      <div className="cart-layout">
        <section className="panel form-stack" aria-label="Purchased items">
          <h3>Items</h3>
          <ul className="form-stack">
            {order.items.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>
                  {[item.edition, item.format, item.color, item.size]
                    .filter(Boolean)
                    .join(" · ") || item.sku}
                </p>
                <p>
                  {item.quantity} × {formatMoney(item.unitPricePoisha)} ·{" "}
                  {formatMoney(item.totalPoisha)}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel form-stack" aria-label="Order totals">
          <h3>Payment summary</h3>
          <dl className="product-specifications">
            <div>
              <dt>Items subtotal</dt>
              <dd>{formatMoney(order.subtotalPoisha)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{formatMoney(order.deliveryPoisha)}</dd>
            </div>
            {order.vatPoisha > 0 && (
              <div>
                <dt>VAT total (included and added)</dt>
                <dd>{formatMoney(order.vatPoisha)}</dd>
              </div>
            )}
            {order.addedVatPoisha > 0 && (
              <div>
                <dt>VAT added</dt>
                <dd>{formatMoney(order.addedVatPoisha)}</dd>
              </div>
            )}
            <div>
              <dt>Total</dt>
              <dd>{formatMoney(order.totalPoisha)}</dd>
            </div>
            <div>
              <dt>Cash on delivery</dt>
              <dd>
                {order.paymentStatus === "cash_collected"
                  ? "Cash collection recorded"
                  : "Unpaid"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
      <div className="editor-grid">
        <section className="panel form-stack" aria-label="Delivery address">
          <h3>Delivery address</h3>
          <p>
            {order.contact.name}
            <br />
            {order.contact.phone}
            {order.contact.email && (
              <>
                <br />
                {order.contact.email}
              </>
            )}
          </p>
          <p>
            {order.address.addressLine}
            <br />
            {order.address.area}, {order.address.district},{" "}
            {order.address.division}
            {order.address.postalCode && <> · {order.address.postalCode}</>}
          </p>
          <p>
            {order.delivery.name} · Expected {order.delivery.minDays}–
            {order.delivery.maxDays} days.
          </p>
          {order.carrier && (
            <p>
              Carrier: {order.carrier}
              <br />
              Tracking reference: {order.trackingReference}
            </p>
          )}
        </section>
        <section className="panel form-stack" aria-label="Order timeline">
          <h3>Order timeline</h3>
          <ol className="form-stack">
            {order.events.map((event) => (
              <li key={event.id}>
                <strong>{event.kind.replaceAll("_", " ")}</strong>
                <p>{formatDhakaDateTime(new Date(event.createdAt))}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
