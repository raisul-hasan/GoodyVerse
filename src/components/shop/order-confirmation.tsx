import Link from "next/link";
import { OrderDetailView, type OrderDetail } from "../customer/order-detail";
export function OrderConfirmation({ order }: { order: OrderDetail }) {
  return (
    <div className="form-stack">
      <header>
        <p className="eyebrow">Order received</p>
        <h1>Thank you for your order</h1>
        <p>
          Your reference is <strong>{order.number}</strong>. Keep this browser
          session to access a guest order.
        </p>
        <p>
          The shop will review your COD order. No email or SMS has been sent by
          this development app.
        </p>
      </header>
      <OrderDetailView order={order} allowCancel />
      <div className="button-row">
        <Link href="/track-order" prefetch={false}>
          Track an order
        </Link>
        <Link href="/shop" prefetch={false}>
          Continue shopping
        </Link>
        <Link href="/account/orders" prefetch={false}>
          Account orders
        </Link>
      </div>
    </div>
  );
}
