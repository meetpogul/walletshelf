"use client";

import {
  startTransition,
  useActionState,
  useContext,
  useRef,
  useState,
} from "react";
import { QueryClientContext } from "@tanstack/react-query";

import { emptyActionState } from "./state";
import { enqueueMutation } from "@/platform/sync/queue-manager";

import type { ActionState } from "./state";

type ServerAction = (
  previousState: ActionState,
  formData: FormData,
) => ActionState | Promise<ActionState>;

type OfflineQueueOptions = {
  actionName: string;
  invalidateKeys: string[][];
  store: string;
};

export function useServerActionForm(
  action: ServerAction,
  offlineQueue?: OfflineQueueOptions,
) {
  const queryClient = useContext(QueryClientContext);
  const formRef = useRef<HTMLFormElement>(null);
  const [offlineState, setOfflineState] = useState<ActionState | null>(null);
  const [actionState, formAction, isPending] = useActionState(
    action,
    emptyActionState,
  );

  async function submitFormData() {
    if (!formRef.current) {
      return;
    }

    const formData = new FormData(formRef.current);
    const isOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;

    if (isOffline && offlineQueue) {
      await enqueueMutation({
        action: offlineQueue.actionName,
        actionType: "stateful",
        invalidateKeys: offlineQueue.invalidateKeys,
        payload: formDataToPayload(formData),
        rollbackData: null,
        store: offlineQueue.store,
      });
      if (queryClient) {
        queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
      }
      setOfflineState({
        fieldErrors: {},
        message: "Saved offline. It will sync when you're back online.",
        ok: true,
      });

      return;
    }

    setOfflineState(null);
    startTransition(() => {
      formAction(formData);
    });
  }

  return {
    formRef,
    isPending,
    state: offlineState ?? actionState,
    submitFormData,
  };
}

function formDataToPayload(formData: FormData): Record<string, string> {
  const payload: Record<string, string> = {};

  for (const [key, value] of formData.entries()) {
    payload[key] = value instanceof File ? value.name : String(value);
  }

  return payload;
}
