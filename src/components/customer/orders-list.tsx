import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { formatDhakaDate } from "@/lib/dates";
import type { listCustomerOrders } from "@/server/orders/read";
export function OrdersList({
  rows,
}: {
  rows: Awaited<ReturnType<typeof listCustomerOrders>>["rows"];
}) {
  if (!rows.length)
    return (
      <div className="panel form-stack">
        <h3>No orders yet</h3>
        <p>
          Your account orders will appear here after checkout or an explicit
          guest-order claim.
        </p>
        <Link href="/shop" prefetch={false}>
          Explore the shop
        </Link>
      </div>
    );
  return (
    <div className="table-scroll">
      <table className="admin-table">
        <caption className="sr-only">Your orders, newest first</caption>
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Date</th>
            <th scope="col">Total</th>
            <th scope="col">Status</th>
            <th scope="col">Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.number}</th>
              <td>{formatDhakaDate(new Date(row.createdAt))}</td>
              <td>{formatMoney(row.totalPoisha)}</td>
              <td>{row.status.replaceAll("_", " ")}</td>
              <td>
                <Link
                  href={`/account/orders/${row.id}`}
                  prefetch={false}
                  aria-label={`View order ${row.number}`}
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
