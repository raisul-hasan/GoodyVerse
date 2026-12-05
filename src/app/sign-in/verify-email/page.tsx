import { customerAccountsEnabled } from "@/server/config/env";
import { CompleteEmailForm } from "@/components/customer/complete-email-form";
export const metadata = { title: "Verify email — Goody Verse" };
export default function VerifyEmailPage() {
  return (
    <section className="auth-panel form-stack">
      <h1>Verify your email</h1>
      <p>Confirm the email address for your account.</p>
      {customerAccountsEnabled() ? (
        <CompleteEmailForm purpose="verify" />
      ) : (
        <p role="status">Customer accounts are temporarily unavailable.</p>
      )}
    </section>
  );
}
