"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container-shell content-section form-stack">
      <h1>Checkout could not be loaded</h1>
      <p role="alert">Your cart is safe. Try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
