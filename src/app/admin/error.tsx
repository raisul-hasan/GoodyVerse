"use client";
import { Button } from "@/components/ui/button";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <section>
      <h2>Admin is temporarily unavailable</h2>
      <p>Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
