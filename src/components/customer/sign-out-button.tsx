"use client";
import { useShopping } from "../shop/shopping-provider";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { postCustomerAuth } from "@/server/customer-auth/client";
import { Button } from "../ui/button";
export function CustomerSignOutButton() {
  const router = useRouter();
  const shopping = useShopping();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="form-stack">
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <Button
        loading={pending}
        onClick={async () => {
          shopping?.reset();
          setPending(true);
          setError("");
          try {
            await postCustomerAuth("sign-out");
            shopping?.reset();
            void shopping?.refresh();
            router.replace("/sign-in");
          } catch {
            void shopping?.refresh();
            setError("Sign-out could not complete. Please try again.");
            setPending(false);
          }
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
