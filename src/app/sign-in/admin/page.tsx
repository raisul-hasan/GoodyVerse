import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/sign-in-form";
import { readPasswordSession } from "@/server/auth/admin-session";
export const metadata = { title: "Admin sign-in — Goody Verse" };
export default async function AdminSignIn() {
  const session = await readPasswordSession(new Headers(await headers()));
  if (session)
    redirect(
      session.user.twoFactorEnabled
        ? "/sign-in/admin/two-factor"
        : "/sign-in/admin/enroll",
    );
  return (
    <section className="auth-panel">
      <p className="eyebrow">Goody Verse admin</p>
      <h1>Sign in</h1>
      <p>Manage the shop with your private administrator account.</p>
      <SignInForm />
    </section>
  );
}
