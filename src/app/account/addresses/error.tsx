"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="form-stack">
      <h2>Saved addresses could not load</h2>
      <p role="alert">Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
