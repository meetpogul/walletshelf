"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { emptyActionState } from "@/lib/actions/state";
import { useOnline } from "@/lib/ui/use-online";

import { sendFeedbackAction } from "../server/actions";

export function FeedbackCard() {
  const online = useOnline();
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    sendFeedbackAction,
    emptyActionState,
  );

  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">Tell us what you think</CardTitle>
      </CardHeader>
      <CardContent>
        {online ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const formData = new FormData(event.currentTarget);
              startTransition(() => action(formData));
            }}
            ref={form}
          >
            <label className="text-muted-foreground text-sm" htmlFor="message">
              What works, what is confusing, what is missing?
            </label>
            <textarea
              className="border-input bg-background focus-visible:ring-ring/50 min-h-24 rounded-md border px-3 py-2 text-base outline-none focus-visible:ring-[3px] md:text-sm"
              id="message"
              maxLength={2000}
              name="message"
              required
            />
            <AuthMessage state={state} />
            <Button className="self-start" disabled={pending}>
              {pending ? "Sending..." : "Send"}
            </Button>
          </form>
        ) : (
          <NeedsInternet inline reason="feature" />
        )}
      </CardContent>
    </Card>
  );
}
