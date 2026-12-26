"use client";

import { isTransactionChangeAction } from "@/features/transactions/domain/change";
import { emptyActionState } from "@/lib/actions/state";

import { ACTION_REGISTRY } from "./action-registry";
import {
  getQueuedMutations,
  markApplied,
  markDelayed,
  markFailed,
  markSynced,
} from "./queue-manager";

import type { TransactionChangeResult } from "@/features/transactions/domain/change";
import type { QueuedMutation } from "@/platform/indexed-db/config";

export type PushSyncResult =
  | { status: "offline" | "signed-out" }
  // `delayed`: the server could not take some entry yet.
  | { delayed: boolean; failed: number; status: "done"; synced: number };

// Why sending had to stop; the remaining entries wait for the next run.
type Stop = "offline" | "signed-out" | "later" | null;

const TRANSACTIONS_URL = "/api/sync/transactions";
const BATCH_SIZE = 50;

export async function pushSync(): Promise<PushSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline" };
  }

  const queued = await getQueuedMutations();
  const pending = queued.filter((mutation) => mutation.status !== "applied");
  const counts = { failed: 0, synced: 0 };
  let stop: Stop = null;
  let index = 0;

  while (index < pending.length && !stop) {
    const mutation = pending[index];

    if (mutation.status === "failed") {
      counts.failed++;
      index++;
    } else if (isTransactionChangeAction(mutation.action)) {
      const batch = takeTransactionBatch(pending, index);
      stop = await sendTransactions(batch, counts);
      index += batch.length;
    } else {
      stop = await replayAction(mutation, counts);
      index++;
    }
  }

  if (stop === "offline" || stop === "signed-out") {
    return { status: stop };
  }

  return { ...counts, delayed: stop === "later", status: "done" };
}

function takeTransactionBatch(pending: QueuedMutation[], start: number) {
  const batch: QueuedMutation[] = [];

  for (const mutation of pending.slice(start, start + BATCH_SIZE)) {
    if (
      mutation.status === "failed" ||
      !isTransactionChangeAction(mutation.action)
    ) {
      break;
    }
    batch.push(mutation);
  }

  return batch;
}

async function sendTransactions(
  batch: QueuedMutation[],
  counts: { failed: number; synced: number },
): Promise<Stop> {
  let response: Response;

  try {
    response = await fetch(TRANSACTIONS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        changes: batch.map(({ action, id, payload }) => ({
          action,
          id,
          payload,
        })),
      }),
    });
  } catch {
    return "offline";
  }

  if (response.status === 401) return "signed-out";
  if (!response.ok) return "later";

  let results: TransactionChangeResult[];
  try {
    ({ results } = await response.json());
  } catch {
    // A sign-in or captive-portal page instead of our reply.
    return "later";
  }

  for (const result of results) {
    if (result.status === "applied") {
      await markApplied(result.id);
      counts.synced++;
    } else if (result.status === "rejected") {
      await markFailed(result.id, result.error);
      counts.failed++;
    } else {
      await markDelayed(result.id, result.error);
      return "later";
    }
  }

  return null;
}

// Changes of the other features are replayed through their server actions.
async function replayAction(
  mutation: QueuedMutation,
  counts: { failed: number; synced: number },
): Promise<Stop> {
  const entry = ACTION_REGISTRY[mutation.action];

  if (!entry) {
    await markFailed(mutation.id, `Unknown action: ${mutation.action}`);
    counts.failed++;
    return null;
  }

  const formData = new FormData();
  for (const [key, value] of Object.entries(mutation.payload)) {
    formData.append(key, value);
  }

  try {
    if (entry.type === "stateful") {
      const result = await entry.fn(emptyActionState, formData);

      if (!result.ok) {
        await markFailed(mutation.id, result.message);
        counts.failed++;
        return null;
      }
    } else {
      await entry.fn(formData);
    }
  } catch (error) {
    // fetch() reports an unreachable server as a TypeError.
    if (error instanceof TypeError) return "offline";

    await markFailed(
      mutation.id,
      error instanceof Error ? error.message : "Unknown error",
    );
    counts.failed++;
    return null;
  }

  await markSynced(mutation.id);
  counts.synced++;
  return null;
}
