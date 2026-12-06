"use client";
import { useId, useState, type FormEvent } from "react";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";
import { Input } from "../ui/form-controls";
import { commerceRequest } from "@/server/checkout/client";
import { orderLookupSchema, orderReplySchema } from "@/server/orders/schemas";
import { OrderDetailView, type OrderDetail } from "../customer/order-detail";
export function OrderLookup() {
  const id = useId(),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [order, setOrder] = useState<OrderDetail | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setOrder(null);
    const form = new FormData(event.currentTarget);
    try {
      const input = orderLookupSchema.safeParse({
        number: form.get("number"),
        phone: form.get("phone"),
      });
      if (!input.success)
        throw new Error(
          "Enter your GV- order reference and Bangladesh mobile number.",
        );
      const result = await commerceRequest(
        "/api/orders/lookup",
        input.data,
        orderReplySchema,
      );
      setOrder(result.order);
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
      <form
        className="panel form-stack"
        onSubmit={submit}
        aria-label="Find your order"
      >
        <p>
          Use the browser session where you ordered, or sign in to the account
          that owns the order. A reference and phone alone cannot open an order
          on another device.
        </p>
        <FormField id={`${id}-number`} label="Order reference">
          <Input
            id={`${id}-number`}
            name="number"
            placeholder="GV-"
            required
            pattern="GV-[0-9]{1,20}"
            maxLength={23}
            autoComplete="off"
            disabled={pending}
          />
        </FormField>
        <FormField id={`${id}-phone`} label="Mobile number">
          <Input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            required
            maxLength={40}
            autoComplete="tel"
            disabled={pending}
          />
        </FormField>
        <Button type="submit" loading={pending}>
          Find order
        </Button>
      </form>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {order && (
        <OrderDetailView
          key={`${order.id}:${order.version}`}
          order={order}
          allowCancel
        />
      )}
    </div>
  );
}
