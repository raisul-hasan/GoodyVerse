import Link from "next/link";
import { customerAccountsEnabled } from "@/server/config/env";
import { CustomerAuthForm } from "@/components/customer/auth-form";
import { RequestEmailForm } from "@/components/customer/request-email-form";
export const metadata = { title: "Customer sign-in — Goody Verse" };
export default function CustomerSignInPage() {
  return (
    <div className="container-shell storefront-shell content-section form-stack">
      <header>
        <p className="eyebrow">Your account</p>
        <h1>Welcome to Goody Verse</h1>
        <p>Sign in or create an account with your email address.</p>
      </header>
      {customerAccountsEnabled() ? (
        <>
          <div className="customer-auth-grid">
            <section className="panel form-stack">
              <h2>Sign in</h2>
              <CustomerAuthForm mode="sign-in" />
            </section>
            <section className="panel form-stack">
              <h2>Create account</h2>
              <p className="muted">Verify your email before signing in.</p>
              <CustomerAuthForm mode="register" />
            </section>
          </div>
          <details className="panel">
            <summary>Need another verification email?</summary>
            <RequestEmailForm purpose="verify" />
          </details>
        </>
      ) : (
        <p role="status">
          Customer accounts are temporarily unavailable. Please try again later.
        </p>
      )}
      <Link prefetch={false} href="/shop">
        Continue browsing
      </Link>
    </div>
  );
}
