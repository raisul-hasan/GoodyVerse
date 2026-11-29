import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TwoFactorForm } from "@/components/admin/two-factor-form";
import { readPasswordSession } from "@/server/auth/admin-session";
export const metadata = { title: "Set up authenticator — Goody Verse" };
export default async function EnrollPage() {
  const session = await readPasswordSession(new Headers(await headers()));
  if (!session) redirect("/sign-in/admin");
  if (session.user.twoFactorEnabled) redirect("/sign-in/admin/two-factor");
  return (
    <section className="auth-panel">
      <p className="eyebrow">Protect your account</p>
      <h1>Set up your authenticator</h1>
      <TwoFactorForm mode="enroll" />
    </section>
  );
}
