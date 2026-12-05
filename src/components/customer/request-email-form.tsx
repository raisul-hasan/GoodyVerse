"use client";
import { useId, useState, type FormEvent } from "react";
import { postCustomerAuth } from "@/server/customer-auth/client";
import { Button } from "../ui/button";
import { Input } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
export function RequestEmailForm({ purpose }: { purpose: "verify" | "reset" }) {
  const prefix = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await postCustomerAuth(
        purpose === "verify" ? "request-verification" : "request-reset",
        {
          email: String(data.get("email") ?? ""),
          website: String(data.get("website") ?? ""),
        },
      );
      setMessage(result.message ?? "Check your email for the next steps.");
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Please try again.",
      );
    }
    setPending(false);
  }
  return (
    <form
      className="auth-form"
      onSubmit={submit}
      aria-label={
        purpose === "verify"
          ? "Request verification email"
          : "Request password reset"
      }
      aria-busy={pending}
    >
      <FormField id={prefix + "-email"} label="Email address">
        <Input
          id={prefix + "-email"}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          disabled={pending}
        />
      </FormField>
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={prefix + "-website"}>Website</label>
        <Input
          id={prefix + "-website"}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          maxLength={200}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <Button type="submit" loading={pending}>
        {purpose === "verify" ? "Send verification link" : "Send reset link"}
      </Button>
    </form>
  );
}
