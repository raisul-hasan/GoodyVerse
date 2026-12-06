import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCustomerServices } from "@/server/customer-auth/service";
import { readCustomerSession } from "@/server/customer-auth/session";
import { AccountOverview } from "@/components/customer/account-overview";
import { readAccountOverview } from "@/server/orders/read";
export const metadata = { title: "Your account — Goody Verse" };
export default async function AccountPage() {
  const session = await readCustomerSession(
    new Headers(await headers()),
    await getCustomerServices(),
  );
  if (!session) redirect("/sign-in");
  const data = await readAccountOverview({
    kind: "customer",
    userId: session.userId,
    sessionId: session.id,
    securityVersion: session.user.securityVersion,
  });
  return <AccountOverview data={data} />;
}
