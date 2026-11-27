"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <>
      <h1>We could not load this page</h1>
      <p>Please try again.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
      <Link href="/">Return to Goody Verse</Link>
    </>
  );
}
