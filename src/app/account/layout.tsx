import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { customerAccountsEnabled } from "@/server/config/env";
import { getCustomerServices } from "@/server/customer-auth/service";
import { readCustomerSession } from "@/server/customer-auth/session";
import { readAccountIdentity } from "@/server/orders/read";
import { AccountNavigation } from "@/components/customer/account-navigation";
export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!customerAccountsEnabled()) redirect("/sign-in");
  const session = await readCustomerSession(
    new Headers(await headers()),
    await getCustomerServices(),
  );
  if (!session) redirect("/sign-in");
  const identity = await readAccountIdentity({
    kind: "customer",
    userId: session.userId,
    sessionId: session.id,
    securityVersion: session.user.securityVersion,
  });
  return (
    <div className="container-shell storefront-shell content-section">
      <header className="account-page-heading">
        <p className="eyebrow">Home / My account</p>
        <h1>My account</h1>
        <p>Manage your orders and delivery addresses.</p>
      </header>
      <div className="account-layout">
        <AccountNavigation
          name={identity.name}
          memberSince={identity.createdAt}
        />
        <div className="account-content">{children}</div>
      </div>
    </div>
  );
}
