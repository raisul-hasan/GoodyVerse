"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import { Input } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { signInAdministrator } from "@/server/auth/client";

export function SignInForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await signInAdministrator({
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
      });
      router.replace(result.next ?? "/sign-in/admin/two-factor");
      router.refresh();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Sign-in could not complete.",
      );
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="auth-form" aria-busy={pending}>
      <FormField id="admin-email" label="Email address">
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
          required
          disabled={pending}
        />
      </FormField>
      <FormField id="admin-password" label="Password">
        <Input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={12}
          maxLength={128}
          required
          disabled={pending}
        />
      </FormField>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {pending ? "Signing in…" : "Continue"}
      </Button>
      <p className="form-hint">
        Authenticator verification is required before entering admin.
      </p>
    </form>
  );
}
