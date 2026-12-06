import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDatabase } from "@/server/db/client";
import { resolveOrderAuthority } from "@/server/orders/access";
import { listAddresses } from "@/server/addresses/service";
import { readDeliveryChoices } from "@/server/delivery/public";
import { AddressList } from "@/components/customer/address-list";
export default async function Page() {
  const authority = await resolveOrderAuthority(
    new Headers(await headers()),
    getDatabase(),
  );
  if (authority.kind !== "customer") redirect("/sign-in");
  const [initial, choices] = await Promise.all([
    listAddresses(authority.owner),
    readDeliveryChoices(),
  ]);
  return <AddressList initial={initial} divisions={choices.divisions} />;
}
