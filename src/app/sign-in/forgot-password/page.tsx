import Link from "next/link";
import { customerAccountsEnabled } from "@/server/config/env";
import { RequestEmailForm } from "@/components/customer/request-email-form";
export const metadata = { title: "Forgot password — Goody Verse" };
export default function ForgotPasswordPage() {
  return (
    <section className="auth-panel form-stack">
      <h1>Forgot your password?</h1>
      <p>Enter your email to request a password reset link.</p>
      {customerAccountsEnabled() ? (
        <RequestEmailForm purpose="reset" />
      ) : (
        <p role="status">Customer accounts are temporarily unavailable.</p>
      )}
      <Link href="/sign-in" prefetch={false}>
        Back to sign in
      </Link>
    </section>
  );
}
