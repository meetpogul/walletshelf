"use client";

import {
  deleteOne,
  readAll,
  readOne,
  setSyncMeta,
  upsertMany,
} from "@/platform/indexed-db/crud";
import { readDataOwner } from "@/platform/indexed-db/device-data";
import { readDeviceUserId } from "@/platform/supabase/device-user";

import type { SkipReason } from "@/features/transactions/domain/change";
import type { QueuedMutation } from "@/platform/indexed-db/config";

type EnqueueInput = Omit<
  QueuedMutation,
  | "attempts"
  | "createdAt"
  | "error"
  | "id"
  | "lastAttemptAt"
  | "status"
  | "userId"
>;

export const OUTBOX_CHANGED_EVENT = "expense-manager:outbox-changed";

export function notifyOutboxChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OUTBOX_CHANGED_EVENT));
  }
}

export async function enqueueMutation(
  input: EnqueueInput,
  id: string = crypto.randomUUID(),
): Promise<string> {
  const mutation: QueuedMutation = {
    ...input,
    id,
    attempts: 0,
    createdAt: new Date().toISOString(),
    error: null,
    lastAttemptAt: null,
    status: "pending",
    userId: readDataOwner(),
  };

  await upsertMany("_mutation_queue", [mutation]);
  notifyOutboxChanged();
  // Not awaited: it never settles where no service worker is registered.
  void registerBackgroundSync().catch(() => undefined);

  return id;
}

// Entries of the signed-in user, oldest first.
export async function getQueuedMutations(): Promise<QueuedMutation[]> {
  const mutations = await readAll("_mutation_queue");
  const userId = readDeviceUserId();

  return mutations
    .filter(
      (mutation) => !mutation.userId || !userId || mutation.userId === userId,
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export async function markSynced(id: string) {
  await deleteOne("_mutation_queue", id);
}

// Saved on the server; kept until the screen has the server's copy.
export async function markApplied(id: string) {
  await updateMutation(id, { error: null, status: "applied" });
}

// The server refused it: the person has to retry or discard it.
export async function markFailed(id: string, error: string) {
  await updateMutation(id, { error, status: "failed" });
}

const SKIP_MESSAGES: Record<SkipReason, string> = {
  deleted_elsewhere: "Not applied: it has since been deleted.",
  newer_edit: "Not applied: a newer change to it was already saved.",
};

// Out of date by the time it arrived. Kept, so the person is told.
export async function markSkipped(id: string, reason: SkipReason) {
  await updateMutation(id, {
    error: SKIP_MESSAGES[reason],
    skipped: true,
    status: "failed",
  });
}

// Could not be sent this time; it is tried again later.
export async function markDelayed(id: string, error: string) {
  await updateMutation(id, { error, status: "pending" });
}

export async function retryFailedMutation(id: string) {
  await updateMutation(id, { error: null, status: "pending" });
  notifyOutboxChanged();
}

export async function discardMutation(id: string) {
  await deleteOne("_mutation_queue", id);
  notifyOutboxChanged();
}

export async function removeAppliedMutations() {
  const mutations = await getQueuedMutations();

  for (const mutation of mutations) {
    if (mutation.status === "applied") {
      await deleteOne("_mutation_queue", mutation.id);
    }
  }
}

async function updateMutation(
  id: string,
  changes: Pick<QueuedMutation, "error" | "skipped" | "status">,
) {
  const mutation = await readOne("_mutation_queue", id);

  if (!mutation) {
    return;
  }

  await upsertMany("_mutation_queue", [
    {
      ...mutation,
      ...changes,
      attempts: mutation.attempts + 1,
      lastAttemptAt: new Date().toISOString(),
    },
  ]);
}

async function registerBackgroundSync() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  const registration = await navigator.serviceWorker.ready;

  if (!("sync" in registration)) {
    return;
  }

  await (
    registration as ServiceWorkerRegistration & {
      sync: { register: (tag: string) => Promise<void> };
    }
  ).sync.register("sync-mutations");
}

export async function markSyncing(store: string) {
  await setSyncMeta(store, { error: null, status: "syncing" });
}
