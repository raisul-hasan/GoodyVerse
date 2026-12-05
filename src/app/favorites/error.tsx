"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="feedback" role="alert">
      <h2>Your favorites is temporarily unavailable</h2>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
