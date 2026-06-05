"use client";

import { useContext, useState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { QueryClientContext } from "@tanstack/react-query";

import { enqueueMutation } from "@/platform/sync/queue-manager";

type OfflineActionFormProps = {
  action: (formData: FormData) => Promise<void>;
  actionName: string;
  children: ReactNode;
  className?: string;
  invalidateKeys: string[][];
  store: string;
};

export function OfflineActionForm({
  action,
  actionName,
  children,
  className,
  invalidateKeys,
  store,
}: OfflineActionFormProps) {
  const queryClient = useContext(QueryClientContext);
  const [queued, setQueued] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Guard against double-clicks
    if (submitting) {
      event.preventDefault();
      return;
    }
    setSubmitting(true);

    if (typeof navigator === "undefined" || navigator.onLine !== false) {
      // Let the native form action run — submitting state blocks re-entry.
      // Reset after a delay to handle any errors that don't navigate away.
      setTimeout(() => setSubmitting(false), 3000);
      return;
    }

    event.preventDefault();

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
    setSubmitting(false);
  }

  return (
    <form action={action} className={className} onSubmit={handleSubmit}>
      <OfflineFormContent submitting={submitting}>
        {children}
      </OfflineFormContent>
      {queued ? <span className="sr-only">Queued offline</span> : null}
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
