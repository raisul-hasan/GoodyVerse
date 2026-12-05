import { customerAccountsEnabled } from "@/server/config/env";
import { CompleteEmailForm } from "@/components/customer/complete-email-form";
export const metadata = { title: "Reset password — Goody Verse" };
export default function ResetPasswordPage() {
  return (
    <section className="auth-panel form-stack">
      <h1>Set a new password</h1>
      {customerAccountsEnabled() ? (
        <CompleteEmailForm purpose="reset" />
      ) : (
        <p role="status">Customer accounts are temporarily unavailable.</p>
      )}
    </section>
  );
}
