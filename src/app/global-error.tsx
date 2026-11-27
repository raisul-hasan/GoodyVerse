"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>Goody Verse could not load</h1>
          <p>Please try again.</p>
          <button type="button" onClick={reset}>
            Try again
          </button>
          <Link href="/">Return to Goody Verse</Link>
        </main>
      </body>
    </html>
  );
}
