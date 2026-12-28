"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StuckScreen } from "@/components/ui/stuck-screen";

import "./globals.css";

// Replaces the whole layout when the layout itself fails.
export default function GlobalError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <StuckScreen
          description="Your saved entries are safe. Try again, or go back to the home screen."
          title="Something went wrong"
        >
          <Button onClick={() => retry()} type="button">
            Try again
          </Button>
          <Button asChild variant="outline">
            <a href="/dashboard">Go to home</a>
          </Button>
        </StuckScreen>
      </body>
    </html>
  );
}
