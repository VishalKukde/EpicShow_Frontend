"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="app-state" role="alert">
      <h1 className="app-state-title">Something went wrong</h1>
      <p className="app-state-text">This page could not be shown. Please try again.</p>
      <div className="app-state-actions">
        <button type="button" onClick={reset} className="app-state-button app-state-button-primary">
          Try again
        </button>
        <Link href="/" className="app-state-button">
          Back to home
        </Link>
      </div>
    </main>
  );
}
