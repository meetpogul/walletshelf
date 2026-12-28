"use client";

import { isTransactionChangeAction } from "@/features/transactions/domain/change";
import {
  getQueuedMutations,
  markApplied,
  markDelayed,
  markFailed,
  markSkipped,
  markSynced,
} from "./queue-manager";
import { replayChange } from "./replay-action";

import type { ReplayResult } from "./replay-action";

import type { TransactionChangeResult } from "@/features/transactions/domain/change";
import type { QueuedMutation } from "@/platform/indexed-db/config";
import { isOutageStatus } from "@/shared/application/outage";

export type PushSyncResult =
  | { status: "offline" | "signed-out" | "unreachable" }
  // `delayed`: the server could not take some entry yet.
  | ({ delayed: boolean; status: "done" } & Counts);

type Counts = { failed: number; skipped: number; synced: number };

// Why sending had to stop; the remaining entries wait for the next run.
type Stop = "offline" | "signed-out" | "unreachable" | "later" | null;

const TRANSACTIONS_URL = "/api/sync/transactions";
const BATCH_SIZE = 50;
// Longer than a read: the server saves a whole batch before it answers.
const PUSH_TIMEOUT_MS = 60_000;

export async function pushSync(): Promise<PushSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline" };
  }

  const queued = await getQueuedMutations();
  const pending = queued.filter((mutation) => mutation.status !== "applied");
  const counts = { failed: 0, skipped: 0, synced: 0 };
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

  if (stop && stop !== "later") {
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
  counts: Counts,
): Promise<Stop> {
  let response: Response;

  try {
    response = await fetch(TRANSACTIONS_URL, {
      method: "POST",
      signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        changes: batch.map(({ action, createdAt, id, payload }) => ({
          action,
          ageMs: ageOf(createdAt),
          id,
          payload,
        })),
      }),
    });
  } catch {
    return "offline";
  }

  if (response.status === 401) return "signed-out";
  if (isOutageStatus(response.status)) return "unreachable";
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
    } else if (result.status === "skipped") {
      await markSkipped(result.id, result.reason);
      counts.skipped++;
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
  counts: Counts,
): Promise<Stop> {
  let result: ReplayResult;

  try {
    result = await replayChange(
      mutation.action,
      mutation.payload,
      ageOf(mutation.createdAt),
    );
  } catch (error) {
    // fetch() reports an unreachable server as a TypeError.
    if (error instanceof TypeError) return "offline";
    // An expired sign-in is redirected. The change stays queued for later.
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      return "signed-out";
    }

    await markFailed(
      mutation.id,
      error instanceof Error ? error.message : "Unknown error",
    );
    counts.failed++;
    return null;
  }

  if (result.status === "delayed") return "unreachable";

  if (result.status === "failed") {
    await markFailed(mutation.id, result.message);
    counts.failed++;
  } else if (result.status === "skipped") {
    await markSkipped(mutation.id, result.reason);
    counts.skipped++;
  } else {
    await markSynced(mutation.id);
    counts.synced++;
  }

  return null;
}

// How long ago the change was made, by this device's own clock.
function ageOf(createdAt: string) {
  return Math.max(0, Date.now() - Date.parse(createdAt));
}
