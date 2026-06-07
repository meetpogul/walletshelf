"use client";

import { useContext, useState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { QueryClientContext } from "@tanstack/react-query";

import { errorHaptic, successHaptic } from "@/lib/native/haptics";
import { enqueueMutation } from "@/platform/sync/queue-manager";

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

    setSubmitting(true);
    setErrorMessage("");

    if (typeof navigator === "undefined" || navigator.onLine !== false) {
      try {
        const formData = new FormData(event.currentTarget);
        await action(formData);
        await successHaptic();
      } catch (err) {
        console.error("Action execution failed:", err);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "The action could not be completed.",
        );
        await errorHaptic();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    await enqueueMutation({
      action: actionName,
      actionType: "plain",
      invalidateKeys,
      payload: formDataToPayload(new FormData(event.currentTarget)),
      rollbackData: null,
      store,
    });
    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
    }
    setQueued(true);
    await successHaptic();
    setSubmitting(false);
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
