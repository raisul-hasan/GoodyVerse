import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCustomerServices } from "@/server/customer-auth/service";
import { readCustomerSession } from "@/server/customer-auth/session";
import { CustomerSignOutButton } from "@/components/customer/sign-out-button";
export const metadata = { title: "Your account — Goody Verse" };
export default async function AccountPage() {
  const session = await readCustomerSession(
    new Headers(await headers()),
    await getCustomerServices(),
  );
  if (!session) redirect("/sign-in");
  return (
    <section className="form-stack">
      <header>
        <p className="eyebrow">Your account</p>
        <h1>Hello, {session.user.name}</h1>
      </header>
      <dl className="product-specifications">
        <div>
          <dt>Name</dt>
          <dd>{session.user.name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{session.user.email}</dd>
        </div>
        <div>
          <dt>Email status</dt>
          <dd>Verified</dd>
        </div>
      </dl>
      <div>
        <CustomerSignOutButton />
      </div>
    </section>
  );
}
