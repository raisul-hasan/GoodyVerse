"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "../ui/button";
import { commerceRequest } from "@/server/checkout/client";
import { orderReplySchema } from "@/server/orders/schemas";
const claimsSchema = z.object({
  ok: z.literal(true),
  claims: z.array(
    z.strictObject({
      id: z.uuid(),
      version: z.number().int(),
      number: z.string(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export function GuestOrderClaim() {
  const router = useRouter(),
    [claims, setClaims] = useState<z.infer<typeof claimsSchema>["claims"]>([]),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const request = useRef<{
    id: string;
    version: number;
    requestId: string;
  } | null>(null);
  useEffect(() => {
    let active = true;
    void commerceRequest("/api/orders/claimable", {}, claimsSchema)
      .then((reply) => {
        if (active) setClaims(reply.claims);
      })
      .catch(() => {
        if (active)
          setError("Guest orders could not be checked. Reload to try again.");
      });
    return () => {
      active = false;
    };
  }, []);
  async function claim(id: string, version: number) {
    setPending(true);
    setError("");
    if (request.current?.id !== id)
      request.current = { id, version, requestId: crypto.randomUUID() };
    try {
      await commerceRequest(
        "/api/orders/claim",
        request.current,
        orderReplySchema,
      );
      setClaims((current) => current.filter((order) => order.id !== id));
      request.current = null;
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please retry.");
    } finally {
      setPending(false);
    }
  }
  if (!claims.length && !error) return null;
  return (
    <section className="panel form-stack" aria-label="Claim guest orders">
      <h3>Guest orders in this browser</h3>
      <p>
        These orders have the same email as your verified account. Add each
        order deliberately to make it available in your account.
      </p>
      {claims.map((order) => (
        <div key={order.id} className="button-row">
          <span>{order.number}</span>
          <Button
            loading={pending}
            onClick={() => void claim(order.id, order.version)}
          >
            Add {order.number} to my account
          </Button>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
