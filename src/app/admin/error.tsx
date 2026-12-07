"use client";
import { Button } from "@/components/ui/button";
export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <section className="editor-card form-stack">
      <h2>Admin is temporarily unavailable</h2>
      <p>Your saved records are preserved. Try loading this page again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
