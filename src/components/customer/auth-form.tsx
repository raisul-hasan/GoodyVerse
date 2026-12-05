"use client";
import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useShopping } from "../shop/shopping-provider";
import { useRouter } from "next/navigation";
import { postCustomerAuth } from "@/server/customer-auth/client";
import { Button } from "../ui/button";
import { Input, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
export function CustomerAuthForm({ mode }: { mode: "register" | "sign-in" }) {
  const router = useRouter();
  const shopping = useShopping();
  const prefix = useId();
  const [pending, setPending] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const registering = mode === "register";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!registering) shopping?.reset();
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await postCustomerAuth(mode, {
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
        website: String(data.get("website") ?? ""),
        ...(registering
          ? { name: String(data.get("name") ?? "") }
          : { rememberMe: data.get("rememberMe") === "on" }),
      });
      if (result.next) {
        shopping?.reset();
        void shopping?.refresh();
        router.replace(result.next);
        return;
      }
      setMessage(result.message ?? "Check your email for the next steps.");
      form.reset();
    } catch (failure) {
      void shopping?.refresh();
      setError(
        failure instanceof Error ? failure.message : "Please try again.",
      );
    }
    setPending(false);
  }
  return (
    <form
      onSubmit={submit}
      aria-label={registering ? "Create account" : "Customer sign in"}
      aria-busy={pending}
      className="auth-form"
    >
      <fieldset disabled={pending} className="form-stack customer-form-fields">
        <legend className="sr-only">
          {registering ? "Registration details" : "Sign-in details"}
        </legend>
        {registering && (
          <FormField id={prefix + "-name"} label="Full name">
            <Input
              id={prefix + "-name"}
              name="name"
              autoComplete="name"
              maxLength={100}
              required
            />
          </FormField>
        )}
        <FormField id={prefix + "-email"} label="Email address">
          <Input
            id={prefix + "-email"}
            name="email"
            type="email"
            autoComplete={registering ? "email" : "username"}
            maxLength={254}
            required
          />
        </FormField>
        <FormField
          id={prefix + "-password"}
          label="Password"
          hint="Use 12–128 characters."
        >
          <Input
            id={prefix + "-password"}
            name="password"
            aria-describedby={prefix + "-password-hint"}
            type={visible ? "text" : "password"}
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={12}
            maxLength={128}
            required
          />
        </FormField>
        <Button
          variant="ghost"
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
        >
          {visible ? "Hide password" : "Show password"}
        </Button>
        {!registering && (
          <Checkbox name="rememberMe" label="Remember me for seven days" />
        )}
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
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <Button type="submit" loading={pending}>
        {registering ? "Create account" : "Sign in"}
      </Button>
      {!registering && (
        <Link prefetch={false} href="/sign-in/forgot-password">
          Forgot password?
        </Link>
      )}
    </form>
  );
}
