"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container-shell content-section form-stack">
      <h1>Order lookup could not load</h1>
      <p role="alert">Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
