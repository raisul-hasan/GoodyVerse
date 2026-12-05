"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { postCustomerAuth } from "@/server/customer-auth/client";
import { proofTokenSchema } from "@/server/customer-auth/schemas";
import { Button } from "../ui/button";
import { Input } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
export function CompleteEmailForm({
  purpose,
}: {
  purpose: "verify" | "reset";
}) {
  const id = useId();
  const proof = useRef("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    // Preserve the captured proof through React development Strict Mode's effect replay.
    // The ref belongs only to this mounted form and is released on unmount.
    const fragment = window.location.hash.slice(1);
    if (fragment) proof.current = fragment;
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setError("");
    try {
      const parsed = proofTokenSchema.safeParse(proof.current);
      if (!parsed.success)
        throw new Error(
          "This link is invalid, expired or already used. Request a new one.",
        );
      const result = await postCustomerAuth(
        purpose === "verify" ? "verify-email" : "reset-password",
        {
          token: parsed.data,
          ...(purpose === "reset"
            ? { password: String(data.get("password") ?? "") }
            : {}),
        },
      );
      proof.current = "";
      form.reset();
      setMessage(result.message ?? "Completed. You can now sign in.");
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
      aria-busy={pending}
      aria-label={
        purpose === "verify"
          ? "Confirm email verification"
          : "Set a new password"
      }
    >
      {purpose === "reset" && !message && (
        <FormField
          id={id + "-password"}
          label="New password"
          hint="Use 12–128 characters."
        >
          <Input
            id={id + "-password"}
            name="password"
            aria-describedby={id + "-password-hint"}
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            disabled={pending}
          />
        </FormField>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      {!message && (
        <Button type="submit" loading={pending}>
          {purpose === "verify" ? "Verify my email" : "Update password"}
        </Button>
      )}
      {message ? (
        <Link prefetch={false} href="/sign-in">
          Continue to sign in
        </Link>
      ) : (
        <Link
          prefetch={false}
          href={purpose === "verify" ? "/sign-in" : "/sign-in/forgot-password"}
        >
          Request a new link
        </Link>
      )}
    </form>
  );
}
