import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/dates";
import type { listAdminOrders } from "@/server/orders/read";
export function AdminOrderList({
  data,
}: {
  data: Awaited<ReturnType<typeof listAdminOrders>>;
}) {
  const suffix = data.status ? `&status=${data.status}` : "";
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Commerce</p>
        <h1>Orders</h1>
        <p>{data.count} matching orders · Newest first</p>
      </header>
      <form method="get" className="button-row">
        <label htmlFor="admin-order-status">Order status</label>
        <select
          className="control"
          id="admin-order-status"
          name="status"
          defaultValue={data.status ?? ""}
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
        <button type="submit" className="button">
          Filter orders
        </button>
      </form>
      {data.rows.length ? (
        <div className="table-scroll">
          <table className="admin-table">
            <caption className="sr-only">
              Orders awaiting or completing fulfilment
            </caption>
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Placed</th>
                <th scope="col">Status</th>
                <th scope="col">Payment</th>
                <th scope="col">Total</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.number}</th>
                  <td>{formatDhakaDateTime(new Date(row.createdAt))}</td>
                  <td>
                    {row.status}
                    {row.status === "pending" &&
                      row.requiresPhoneConfirmation && (
                        <p className="form-hint">Phone confirmation required</p>
                      )}
                  </td>
                  <td>{row.paymentStatus.replaceAll("_", " ")}</td>
                  <td>{formatMoney(row.totalPoisha)}</td>
                  <td>
                    <Link
                      prefetch={false}
                      href={`/admin/orders/${row.id}`}
                      aria-label={`Open order ${row.number}`}
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel">
          <h2>No matching orders</h2>
          <p>Placed orders will appear here. Try another status if needed.</p>
        </div>
      )}
      <nav className="button-row" aria-label="Admin order pages">
        {data.page > 1 && (
          <Link prefetch={false} href={`?page=${data.page - 1}${suffix}`}>
            Previous
          </Link>
        )}
        {data.page * 20 < data.count && (
          <Link prefetch={false} href={`?page=${data.page + 1}${suffix}`}>
            Next
          </Link>
        )}
      </nav>
    </section>
  );
}
