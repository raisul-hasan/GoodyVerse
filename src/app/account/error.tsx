"use client";
import { Button } from "@/components/ui/button";
export default function AccountError({ reset }: { reset: () => void }) {
  return (
    <section className="feedback" role="alert">
      <h2>Your account is temporarily unavailable</h2>
      <p>Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
