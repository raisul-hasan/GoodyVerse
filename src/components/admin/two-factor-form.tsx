"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "../ui/button";
import { Checkbox, Input } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { postAdminAuth } from "@/server/auth/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function leave() {
    setPending(true);
    setError("");
    try {
      await postAdminAuth("logout");
      router.replace("/sign-in/admin");
      router.refresh();
    } catch {
      setError("Sign-out could not complete. Please try again.");
      setPending(false);
    }
  }
  return (
    <div>
      <Button variant="ghost" onClick={leave} loading={pending}>
        Sign out
      </Button>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}
export function TwoFactorForm({ mode }: { mode: "enroll" | "verify" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [enrollment, setEnrollment] = useState<{
    secret: string;
    qrCode: string;
  } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [recovery, setRecovery] = useState(false);
  async function begin() {
    setPending(true);
    setError("");
    try {
      const result = await postAdminAuth("enroll");
      if (!result.secret || !result.qrCode)
        throw new Error("Setup could not complete. Please try again.");
      setEnrollment({ secret: result.secret, qrCode: result.qrCode });
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Setup could not complete.",
      );
    } finally {
      setPending(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await postAdminAuth(
        mode === "enroll" ? "confirm" : recovery ? "recover" : "verify",
        { code: String(data.get("code") ?? "") },
      );
      if (mode === "enroll") {
        if (!result.recoveryCodes)
          throw new Error(
            "Recovery codes were not returned. Please sign in again.",
          );
        setEnrollment(null);
        setCodes(result.recoveryCodes);
      } else {
        router.replace(result.next ?? "/admin");
        router.refresh();
      }
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Verification could not complete.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="auth-form">
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {codes.length > 0 ? (
        <section className="auth-form" aria-labelledby="recovery-heading">
          <h2 id="recovery-heading">Save your recovery codes</h2>
          <p>
            Keep these somewhere private. Each code works once if you lose
            access to your authenticator. They are shown only now.
          </p>
          <ul className="recovery-codes">
            {codes.map((code) => (
              <li key={code}>
                <code className="security-key">{code}</code>
              </li>
            ))}
          </ul>
          <Checkbox
            label="I saved these recovery codes"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
          />
          <Button
            disabled={!saved}
            onClick={() => {
              router.replace("/admin");
              router.refresh();
            }}
          >
            Continue to admin
          </Button>
        </section>
      ) : mode === "enroll" && !enrollment ? (
        <>
          <p>Use an authenticator app to protect your admin account.</p>
          <Button onClick={begin} loading={pending}>
            Set up authenticator
          </Button>
        </>
      ) : (
        <>
          {enrollment && (
            <>
              <p>
                Scan this code in your authenticator app, then enter its
                six-digit code.
              </p>
              <Image
                src={enrollment.qrCode}
                alt="Authenticator setup QR code"
                width={256}
                height={256}
                unoptimized
                className="auth-qr"
              />
              <details>
                <summary>Enter a setup key instead</summary>
                <code className="security-key">{enrollment.secret}</code>
              </details>
            </>
          )}
          <form className="auth-form" onSubmit={submit} aria-busy={pending}>
            <FormField
              id="admin-code"
              label={recovery ? "Recovery code" : "Authenticator code"}
            >
              <Input
                id="admin-code"
                name="code"
                type="text"
                inputMode={recovery ? "text" : "numeric"}
                autoComplete={recovery ? "off" : "one-time-code"}
                pattern={recovery ? undefined : "[0-9]{6}"}
                minLength={recovery ? 40 : 6}
                maxLength={recovery ? 44 : 6}
                required
                disabled={pending}
              />
            </FormField>
            <Button type="submit" loading={pending}>
              {pending ? "Verifying…" : "Verify"}
            </Button>
          </form>
          {mode === "verify" && (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => {
                setRecovery(!recovery);
                setError("");
              }}
            >
              {recovery ? "Use authenticator instead" : "Use a recovery code"}
            </Button>
          )}
        </>
      )}
      <SignOutButton />
    </div>
  );
}
