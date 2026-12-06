import Link from "next/link";
import type { readAccountOverview } from "@/server/orders/read";
import { OrdersList } from "./orders-list";
import { GuestOrderClaim } from "./guest-order-claim";
export function AccountOverview({
  data,
}: {
  data: Awaited<ReturnType<typeof readAccountOverview>>;
}) {
  const address = data.defaultAddress;
  return (
    <section className="form-stack">
      <header>
        <h2>Hello, {data.identity.name}</h2>
        <p>Here is what is happening with your account.</p>
      </header>
      <dl className="account-statistics">
        {[
          { label: "Total orders", value: data.totalOrders },
          { label: "Favorites", value: data.favoriteCount },
          { label: "In your cart", value: data.cartUnits },
        ].map((stat) => (
          <div key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <GuestOrderClaim />
      <section className="account-section form-stack">
        <header className="section-heading-row">
          <h3>Recent orders</h3>
          <Link href="/account/orders" prefetch={false}>
            View all
          </Link>
        </header>
        <OrdersList rows={data.recentOrders} />
      </section>
      <div className="editor-grid">
        <section className="account-section form-stack">
          <header className="section-heading-row">
            <h3>Delivery address</h3>
            <Link href="/account/addresses" prefetch={false}>
              Manage
            </Link>
          </header>
          {address ? (
            <>
              <p>
                {address.recipientName}
                <br />
                {address.addressLine}
                <br />
                {address.area}, {address.district}, {address.division}
              </p>
              {!address.available && (
                <p>
                  This area is no longer available. Choose another before
                  checking out.
                </p>
              )}
            </>
          ) : (
            <p>No default delivery address is saved.</p>
          )}
        </section>
        <section className="account-section form-stack">
          <h3>Account details</h3>
          <dl className="product-specifications">
            <div>
              <dt>Name</dt>
              <dd>{data.identity.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{data.identity.email}</dd>
            </div>
            <div>
              <dt>Email status</dt>
              <dd>Verified</dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  );
}
