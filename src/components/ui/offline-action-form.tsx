"use client";

import { useContext, useState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { QueryClientContext } from "@tanstack/react-query";

import { errorHaptic, successHaptic } from "@/lib/native/haptics";
import { enqueueMutation } from "@/platform/sync/queue-manager";
import { announce } from "@/platform/sync/sync-state";
import { friendlyMessage } from "@/shared/application/friendly-message";

type OfflineActionFormProps = {
  action: (formData: FormData) => Promise<void>;
  actionName: string;
  children: ReactNode;
  className?: string;
  confirmMessage?: string | ((formData: FormData) => string);
  invalidateKeys: string[][];
  store: string;
};

export function OfflineActionForm({
  action,
  actionName,
  children,
  className,
  confirmMessage,
  invalidateKeys,
  store,
}: OfflineActionFormProps) {
  const queryClient = useContext(QueryClientContext);
  const [queued, setQueued] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Guard against double-clicks
    if (submitting) {
      return;
    }

    if (confirmMessage) {
      const message =
        typeof confirmMessage === "function"
          ? confirmMessage(new FormData(event.currentTarget))
          : confirmMessage;
      if (!window.confirm(message)) {
        return;
      }
    }

    // Read now: the event no longer points at the form after an await.
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setErrorMessage("");

    try {
      if (typeof navigator === "undefined" || navigator.onLine !== false) {
        try {
          await action(formData);
          // The server's page cache does not reach the lists held here.
          for (const queryKey of invalidateKeys) {
            void queryClient?.invalidateQueries({ queryKey });
          }
          await successHaptic();
          return;
        } catch (err) {
          // Wi-Fi without internet: keep the change and send it later.
          if (!(err instanceof TypeError)) throw err;
        }
      }

      await queue(formData);
    } catch (err) {
      console.error("Action execution failed:", err);
      setErrorMessage(
        err instanceof Error
          ? friendlyMessage(err.message)
          : "That didn't work. Try again in a moment.",
      );
      await errorHaptic();
    } finally {
      setSubmitting(false);
    }
  }

  async function queue(formData: FormData) {
    await enqueueMutation({
      action: actionName,
      actionType: "plain",
      invalidateKeys,
      payload: formDataToPayload(formData),
      rollbackData: null,
      store,
    });
    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
    }
    setQueued(true);
    announce("Saved on this device. It will sync when you're online.");
    await successHaptic();
  }

  return (
    <form className={className} onSubmit={handleSubmit}>
      <OfflineFormContent submitting={submitting}>
        {children}
      </OfflineFormContent>
      {queued ? <span className="sr-only">Queued offline</span> : null}
      {errorMessage ? (
        <span className="text-destructive mt-2 block text-xs" role="alert">
          {errorMessage}
        </span>
      ) : null}
    </form>
  );
}

/**
 * Inner component that reads native useFormStatus so buttons show pending state.
 * Combines with the local `submitting` guard to cover both online and offline paths.
 */
function OfflineFormContent({
  children,
  submitting,
}: {
  children: ReactNode;
  submitting: boolean;
}) {
  const { pending } = useFormStatus();
  const disabled = submitting || pending;

  if (!disabled) {
    return <>{children}</>;
  }

  // Wrap children in a fieldset to disable all nested buttons/inputs at once
  return (
    <fieldset disabled={disabled} className="contents">
      {children}
    </fieldset>
  );
}

function formDataToPayload(formData: FormData): Record<string, string> {
  const payload: Record<string, string> = {};

  for (const [key, value] of formData.entries()) {
    payload[key] = value instanceof File ? value.name : String(value);
  }

  return payload;
}
