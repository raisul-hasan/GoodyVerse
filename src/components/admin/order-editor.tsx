"use client";
import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";
import { Input, Checkbox } from "../ui/form-controls";
import { Dialog } from "../ui/dialog";
import { OrderDetailView } from "../customer/order-detail";
import {
  transitionOrderAction,
  collectCodAction,
} from "@/app/admin/orders/actions";
import type { readAdminOrder } from "@/server/orders/read";
import { takaInput } from "@/server/commerce/client";
import { parseTakaToPoisha } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/dates";
type Operation =
  "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "settle";
const labels = {
  confirmed: "Confirm order",
  packed: "Mark packed",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
  settle: "Record COD cash",
};
export function AdminOrderEditor({
  initial,
}: {
  initial: Awaited<ReturnType<typeof readAdminOrder>>;
}) {
  const id = useId(),
    [order, setOrder] = useState(initial),
    [operation, setOperation] = useState<Operation | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [phoneConfirmed, setPhoneConfirmed] = useState(false),
    [carrier, setCarrier] = useState(""),
    [trackingReference, setTrackingReference] = useState(""),
    [amount, setAmount] = useState(takaInput(initial.totalPoisha)),
    [reference, setReference] = useState("");
  const trigger = useRef<HTMLElement | null>(null),
    retry = useRef<{ key: string; input: Record<string, unknown> } | null>(
      null,
    );
  const next =
    order.status === "pending"
      ? "confirmed"
      : order.status === "confirmed"
        ? "packed"
        : order.status === "packed"
          ? "shipped"
          : order.status === "shipped"
            ? "delivered"
            : null;
  function open(value: Operation, element: HTMLElement) {
    trigger.current = element;
    setOperation(value);
    setError("");
    setMessage("");
  }
  async function perform() {
    if (!operation) return;
    setPending(true);
    setError("");
    try {
      const data =
        operation === "settle"
          ? {
              id: order.id,
              version: order.version,
              amountPoisha: parseTakaToPoisha(amount),
              reference,
            }
          : {
              id: order.id,
              version: order.version,
              status: operation,
              ...(operation === "confirmed" ? { phoneConfirmed } : {}),
              ...(operation === "shipped"
                ? { carrier, trackingReference }
                : {}),
            };
      const key = JSON.stringify(data);
      if (retry.current?.key !== key)
        retry.current = {
          key,
          input: { ...data, requestId: crypto.randomUUID() },
        };
      const reply =
        operation === "settle"
          ? await collectCodAction(retry.current.input)
          : await transitionOrderAction(retry.current.input);
      if (!reply.ok) throw new Error(reply.error);
      setOrder(reply.data);
      setOperation(null);
      retry.current = null;
      setPhoneConfirmed(false);
      setMessage(
        operation === "settle"
          ? "COD cash collection recorded."
          : "Order status updated.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The order could not be updated.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Order administration</p>
        <h1>{order.number}</h1>
        <p>Saved version: {order.version}</p>
      </header>
      <Link href="/admin/orders" prefetch={false}>
        Back to orders
      </Link>
      {message && <p role="status">{message}</p>}
      <OrderDetailView key={`${order.id}:${order.version}`} order={order} />
      <section className="panel form-stack" aria-label="Order actions">
        <h2>Fulfilment</h2>
        {order.status === "pending" && (
          <>
            <p>
              {order.requiresPhoneConfirmation
                ? "A person must confirm this buyer by phone before this order can be confirmed."
                : "Review the order before confirming."}
            </p>
            <Checkbox
              label="I completed the phone confirmation with the buyer"
              checked={phoneConfirmed}
              disabled={pending}
              onChange={(event) => setPhoneConfirmed(event.target.checked)}
            />
          </>
        )}
        {order.status === "packed" && (
          <>
            <FormField id={`${id}-carrier`} label="Carrier">
              <Input
                id={`${id}-carrier`}
                value={carrier}
                maxLength={80}
                disabled={pending}
                onChange={(event) => setCarrier(event.target.value)}
              />
            </FormField>
            <FormField id={`${id}-tracking`} label="Tracking reference">
              <Input
                id={`${id}-tracking`}
                value={trackingReference}
                maxLength={120}
                disabled={pending}
                onChange={(event) => setTrackingReference(event.target.value)}
              />
            </FormField>
            <p>
              Enter actual parcel details. This form does not book a courier.
            </p>
          </>
        )}
        <div className="button-row">
          {next && (
            <Button
              disabled={pending}
              onClick={(event) => open(next, event.currentTarget)}
            >
              {labels[next]}
            </Button>
          )}
          {["pending", "confirmed", "packed"].includes(order.status) && (
            <Button
              variant="destructive"
              disabled={pending}
              onClick={(event) => open("cancelled", event.currentTarget)}
            >
              Cancel order
            </Button>
          )}
        </div>
        {["delivered", "cancelled"].includes(order.status) && (
          <p>This order has completed its fulfilment path.</p>
        )}
      </section>
      {order.status === "delivered" && order.paymentStatus === "unpaid" && (
        <section className="panel form-stack" aria-label="COD cash collection">
          <h2>Record cash received</h2>
          <p>Record only cash actually received for this delivered order.</p>
          <FormField id={`${id}-cash`} label="Amount received (Tk)">
            <Input
              id={`${id}-cash`}
              inputMode="decimal"
              value={amount}
              disabled={pending}
              onChange={(event) => setAmount(event.target.value)}
            />
          </FormField>
          <FormField id={`${id}-reference`} label="Cash collection reference">
            <Input
              id={`${id}-reference`}
              value={reference}
              maxLength={120}
              disabled={pending}
              onChange={(event) => setReference(event.target.value)}
            />
          </FormField>
          <Button
            disabled={pending}
            onClick={(event) => open("settle", event.currentTarget)}
          >
            Record COD cash
          </Button>
        </section>
      )}
      {order.settlement && (
        <section className="panel">
          <h2>Recorded cash collection</h2>
          <p>Reference: {order.settlement.reference}</p>
          <p>{formatDhakaDateTime(new Date(order.settlement.recordedAt))}</p>
        </section>
      )}
      <Dialog
        open={operation !== null}
        onOpenChange={(value) => {
          if (!value && !pending) setOperation(null);
        }}
        title={operation ? `${labels[operation]}?` : "Confirm order action"}
        returnFocusRef={trigger}
      >
        <p>
          {operation === "cancelled"
            ? "Cancel this order and return its reserved stock?"
            : operation === "settle"
              ? "Record the exact COD cash amount as collected?"
              : "Apply this order action to the current saved version?"}
        </p>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Button
          loading={pending}
          variant={operation === "cancelled" ? "destructive" : "primary"}
          onClick={() => void perform()}
        >
          Confirm action
        </Button>
      </Dialog>
    </section>
  );
}
