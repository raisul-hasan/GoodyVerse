"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="form-stack">
      <h1>Orders could not load</h1>
      <p role="alert">Please check your sign-in and try again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
