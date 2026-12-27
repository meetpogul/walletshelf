"use client";

import {
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { QueryClientContext } from "@tanstack/react-query";

import { FormDoneContext } from "./form-done";
import { REQUEST_ID_FIELD } from "./request-id";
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

const queuedState: ActionState = {
  fieldErrors: {},
  message: OFFLINE_ACTION_QUEUED_MESSAGE,
  ok: true,
};

export function useServerActionForm(
  action: ServerAction,
  offlineQueue?: OfflineQueueOptions,
) {
  const queryClient = useContext(QueryClientContext);
  const formRef = useRef<HTMLFormElement>(null);
  // Stays the same until the entry is safely saved or queued.
  const requestId = useRef<string | null>(null);
  const [offlineState, setOfflineState] = useState<ActionState | null>(null);
  const [actionState, formAction, isPending] = useActionState(
    async (previousState: ActionState, formData: FormData) => {
      try {
        const result = await action(previousState, formData);
        if (result.ok) requestId.current = null;

        return result;
      } catch (error) {
        // Wi-Fi without internet: navigator.onLine is true but fetch fails.
        if (!(error instanceof TypeError) || !offlineQueue) throw error;

        await queueOffline(formData);
        return queuedState;
      }
    },
    emptyActionState,
  );

  // Inside a sheet, a saved entry closes it. Once per result.
  const state = offlineState ?? actionState;
  const done = useContext(FormDoneContext);
  const handled = useRef<ActionState | null>(null);
  useEffect(() => {
    if (!done || !state.ok || handled.current === state) return;
    handled.current = state;
    done(state.message);
  }, [done, state]);

  async function queueOffline(formData: FormData) {
    if (!offlineQueue) return;

    requestId.current = null;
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
  }

  async function submitFormData() {
    if (!formRef.current) {
      return;
    }

    const formData = new FormData(formRef.current);
    requestId.current ??= crypto.randomUUID();
    formData.set(REQUEST_ID_FIELD, requestId.current);
    const isOffline =
      typeof navigator !== "undefined" && navigator.onLine === false;

    if (isOffline && offlineQueue) {
      await queueOffline(formData);
      setOfflineState(queuedState);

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
    state,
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
