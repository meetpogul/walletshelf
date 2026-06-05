"use client";

import {
  deleteOne,
  readAll,
  readOne,
  setSyncMeta,
  upsertMany,
  writeAll,
} from "@/platform/indexed-db/crud";

import type { QueuedMutation, StoreName } from "@/platform/indexed-db/config";

type EnqueueInput = Omit<
  QueuedMutation,
  "attempts" | "createdAt" | "error" | "id" | "lastAttemptAt" | "status"
>;

export async function enqueueMutation(input: EnqueueInput): Promise<string> {
  const id = crypto.randomUUID();
  const mutation: QueuedMutation = {
    ...input,
    id,
    attempts: 0,
    createdAt: new Date().toISOString(),
    error: null,
    lastAttemptAt: null,
    status: "pending",
  };

  await upsertMany("_mutation_queue", [mutation]);
  await registerBackgroundSync();

  return id;
}

export async function getPendingMutations(): Promise<QueuedMutation[]> {
  const mutations = await readAll("_mutation_queue");

  return mutations
    .filter((mutation) => mutation.status !== "syncing")
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export async function markSynced(id: string) {
  await deleteOne("_mutation_queue", id);
}

export async function markFailed(id: string, error: string) {
  const mutation = await readOne("_mutation_queue", id);

  if (!mutation) {
    return;
  }

  await upsertMany("_mutation_queue", [
    {
      ...mutation,
      attempts: mutation.attempts + 1,
      error,
      lastAttemptAt: new Date().toISOString(),
      status: "failed",
    },
  ]);
}

export async function getPendingCount() {
  const mutations = await readAll("_mutation_queue");

  return mutations.filter((mutation) => mutation.status !== "syncing").length;
}

export async function rollbackMutation(id: string) {
  const mutation = await readOne("_mutation_queue", id);

  if (!mutation || !Array.isArray(mutation.rollbackData)) {
    return;
  }

  await writeAll(mutation.store as StoreName, mutation.rollbackData as never[]);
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
