"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { StuckScreen } from "@/components/ui/stuck-screen";

export default function ErrorPage({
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
  );
}
