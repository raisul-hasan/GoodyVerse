import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { customerAccountsEnabled } from "@/server/config/env";
import { getCustomerServices } from "@/server/customer-auth/service";
import { readCustomerSession } from "@/server/customer-auth/session";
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
  return (
    <div className="container-shell storefront-shell content-section">
      {children}
    </div>
  );
}
