"use client";

import {
  validateTransactionForm,
  type TransactionInput,
} from "@/features/transactions/domain/validation";
import { todayInputValue } from "@/features/transactions/domain/format";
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
  // A new entry can be taken back straight from the confirmation.
  announce(
    message,
    previous
      ? undefined
      : () => void queueTransactionDelete(savedEntry(id, parsed.data)),
  );

  return { ok: true, fieldErrors: {}, message };
}

// Records the gap between an account here and at the bank. `change` is what the
// balance moves by: below zero when money is missing.
export async function queueBalanceAdjustment(
  accountId: string,
  change: number,
) {
  const id = crypto.randomUUID();
  const entry = {
    accountId,
    amount: Math.round(Math.abs(change) * 100) / 100,
    toAccountId: null,
    type: change > 0 ? ("income" as const) : ("expense" as const),
  };
  await queue(
    "createTransactionAction",
    {
      account_id: accountId,
      amount: String(entry.amount),
      client_id: id,
      date: todayInputValue(),
      is_adjustment: "true",
      merchant_name: "Balance adjustment",
      type: entry.type,
    },
    undefined,
    id,
  );
  announce(
    "Balance updated.",
    () => void queueTransactionDelete(savedEntry(id, entry)),
  );
}

// The part of the new entry that deleting it needs.
function savedEntry(
  id: string,
  input: Pick<
    TransactionInput,
    "accountId" | "toAccountId" | "amount" | "type"
  >,
) {
  return {
    id,
    account_id: input.accountId,
    to_account_id: input.toAccountId,
    amount: input.amount,
    type: input.type,
  } as Transaction;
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
            to_account_id: previous.to_account_id ?? null,
            // Says which entry it was if the change is turned down.
            name: previous.merchant_name || previous.note || null,
          }
        : null,
      store: "transactions",
    },
    id,
  );
}
