"use client";

import { validateTransactionForm } from "@/features/transactions/domain/validation";
import { enqueueMutation } from "@/platform/sync/queue-manager";
import { announce } from "@/platform/sync/sync-state";

import type { TransactionChangeAction } from "@/features/transactions/domain/change";
import type { ActionState } from "@/lib/actions/state";
import type { Transaction } from "../domain/types";

// Every change is written to this device first and sent from there, so it
// works the same with a good network, a bad one or none.

export async function queueTransactionSave(
  formData: FormData,
  previous?: Transaction,
): Promise<ActionState> {
  const parsed = validateTransactionForm(formData);
  if (!parsed.ok) {
    return parsed.state;
  }

  const payload: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    payload[key] = String(value);
  }

  const id = crypto.randomUUID();
  if (!previous) {
    payload.client_id = id;
  }

  try {
    await queue(
      previous ? "updateTransactionAction" : "createTransactionAction",
      payload,
      previous,
      id,
    );
  } catch {
    return {
      ok: false,
      fieldErrors: {},
      message: "Could not save on this device. Please try again.",
    };
  }

  const message = navigator.onLine
    ? previous
      ? "Changes saved."
      : "Saved."
    : "Saved on this device. It will sync when you're back online.";
  announce(message);

  return { ok: true, fieldErrors: {}, message };
}

export async function queueTransactionDelete(previous: Transaction) {
  await queue(
    "deleteTransactionAction",
    { id: previous.id },
    previous,
    crypto.randomUUID(),
  );
  announce("Transaction deleted.");
}

function queue(
  action: TransactionChangeAction,
  payload: Record<string, string>,
  previous: Transaction | undefined,
  id: string,
) {
  return enqueueMutation(
    {
      action,
      actionType: "stateful",
      invalidateKeys: [],
      payload,
      // What the change replaces, to adjust the shown balance until it syncs.
      rollbackData: previous
        ? {
            account_id: previous.account_id,
            amount: previous.amount,
            type: previous.type,
          }
        : null,
      store: "transactions",
    },
    id,
  );
}
