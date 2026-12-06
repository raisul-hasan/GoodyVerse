import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getDatabase } from "@/server/db/client";
import { resolveOrderAuthority } from "@/server/orders/access";
import { listCustomerOrders } from "@/server/orders/read";
import { orderListSchema } from "@/server/orders/schemas";
import { OrdersList } from "@/components/customer/orders-list";
import { GuestOrderClaim } from "@/components/customer/guest-order-claim";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const authority = await resolveOrderAuthority(
    new Headers(await headers()),
    getDatabase(),
  );
  if (authority.kind !== "customer") redirect("/sign-in");
  const parameters = await searchParams,
    checked = orderListSchema.safeParse({
      page: parameters.page ? Number(parameters.page) : 1,
      ...(parameters.status ? { status: parameters.status } : {}),
    });
  const data = await listCustomerOrders(
    authority,
    checked.success ? checked.data : {},
  );
  return (
    <section className="form-stack">
      <header>
        <h2>Your orders</h2>
        <p>{data.count} orders · Newest first</p>
      </header>
      <form method="get" className="button-row">
        <label htmlFor="account-order-status">Status</label>
        <select
          id="account-order-status"
          name="status"
          className="control"
          defaultValue={checked.success ? (checked.data.status ?? "") : ""}
        >
          <option value="">All statuses</option>
          {[
            "pending",
            "confirmed",
            "packed",
            "shipped",
            "delivered",
            "cancelled",
          ].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <button className="button" type="submit">
          Filter orders
        </button>
      </form>
      <GuestOrderClaim />
      <OrdersList rows={data.rows} />
      <nav className="button-row" aria-label="Order pages">
        {data.page > 1 && (
          <Link
            prefetch={false}
            href={`?page=${data.page - 1}${parameters.status ? `&status=${encodeURIComponent(parameters.status)}` : ""}`}
          >
            Previous
          </Link>
        )}
        {data.page * 20 < data.count && (
          <Link
            prefetch={false}
            href={`?page=${data.page + 1}${parameters.status ? `&status=${encodeURIComponent(parameters.status)}` : ""}`}
          >
            Next
          </Link>
        )}
      </nav>
    </section>
  );
}
