"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { postCustomerAuth } from "@/server/customer-auth/client";
import { Button } from "../ui/button";
export function CustomerSignOutButton() {
  const router = useRouter();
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
          setPending(true);
          setError("");
          try {
            await postCustomerAuth("sign-out");
            router.replace("/sign-in");
          } catch {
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
