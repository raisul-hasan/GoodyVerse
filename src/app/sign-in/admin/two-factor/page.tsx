import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TwoFactorForm } from "@/components/admin/two-factor-form";
import { readPasswordSession } from "@/server/auth/admin-session";
import { canPerformAdminAction } from "@/server/auth/permissions";
export const metadata = { title: "Verify authenticator — Goody Verse" };
export default async function VerifyPage() {
  const session = await readPasswordSession(new Headers(await headers()));
  if (!session) redirect("/sign-in/admin");
  if (!session.user.twoFactorEnabled) redirect("/sign-in/admin/enroll");
  if (
    canPerformAdminAction(
      { user: session.user, session, assurance: session.assurance },
      "catalog.read",
    )
  )
    redirect("/admin");
  return (
    <section className="auth-panel">
      <p className="eyebrow">One more check</p>
      <h1>Verify your authenticator</h1>
      <p>Enter the current six-digit code from your authenticator app.</p>
      <TwoFactorForm mode="verify" />
    </section>
  );
}
