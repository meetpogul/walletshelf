"use client";

import {
  startTransition,
  useActionState,
  useContext,
  useRef,
  useState,
} from "react";
import { QueryClientContext } from "@tanstack/react-query";

import { emptyActionState, OFFLINE_ACTION_QUEUED_MESSAGE } from "./state";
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
      const mutationId = crypto.randomUUID();
      const payload = formDataToPayload(formData);

      if (
        offlineQueue.actionName === "createTransactionAction" &&
        offlineQueue.store === "transactions"
      ) {
        payload.client_id = mutationId;
      }

      await enqueueMutation(
        {
          action: offlineQueue.actionName,
          actionType: "stateful",
          invalidateKeys: offlineQueue.invalidateKeys,
          payload,
          rollbackData: null,
          store: offlineQueue.store,
        },
        mutationId,
      );
      if (queryClient) {
        queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
      }
      setOfflineState({
        fieldErrors: {},
        message: OFFLINE_ACTION_QUEUED_MESSAGE,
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
