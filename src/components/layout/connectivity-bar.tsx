"use client";

import { notifyManager, QueryClientContext } from "@tanstack/react-query";
import { useContext, useState, useSyncExternalStore } from "react";
import { CheckIcon, CloudOffIcon, RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";
import {
  discardMutation,
  retryFailedMutation,
} from "@/platform/sync/queue-manager";
import { useOutbox } from "@/platform/sync/use-outbox";
import { useSync } from "@/platform/sync/use-sync";

import type { QueuedMutation } from "@/platform/indexed-db/config";

export function ConnectivityBar() {
  const mounted = useSyncExternalStore(
    subscribeToClientReady,
    getClientSnapshot,
    getServerSnapshot,
  );
  const { isOnline, needsSignIn, notice, syncing, undo, unreachable } =
    useSync();
  const outbox = useOutbox();
  const load = useLoadFailure();
  const [showFailed, setShowFailed] = useState(false);

  const failed = outbox.filter((mutation) => mutation.status === "failed");
  const skipped = failed.filter((mutation) => mutation.skipped).length;
  const waiting = outbox.filter(
    (mutation) => mutation.status !== "failed" && mutation.status !== "applied",
  ).length;

  if (
    !mounted ||
    (isOnline &&
      !needsSignIn &&
      !unreachable &&
      !notice &&
      !waiting &&
      !failed.length &&
      !load.message)
  ) {
    return null;
  }

  // Offline and sync problems explain themselves; this covers the rest.
  const loadMessage =
    !notice && isOnline && !needsSignIn && !unreachable && !failed.length
      ? load.message
      : null;
  const warning =
    !isOnline ||
    unreachable ||
    needsSignIn ||
    failed.length > 0 ||
    Boolean(loadMessage);
  const message = notice
    ? notice
    : !isOnline
      ? waiting
        ? `Offline. ${count(waiting)} saved on this device.`
        : "Offline. New entries are saved on this device."
      : unreachable
        ? waiting
          ? `Can't reach the server. ${count(waiting)} saved on this device.`
          : "Can't reach the server. Showing what's saved on this device."
        : needsSignIn
          ? "Sign in again to sync your changes."
          : failed.length
            ? problems(failed.length - skipped, skipped)
            : loadMessage
              ? loadMessage
              : syncing
                ? "Syncing changes..."
                : `${count(waiting)} waiting to sync.`;

  return (
    <>
      {/* Room at the end of the page, so the bar hides nothing for good. */}
      <div aria-hidden="true" className="h-16 shrink-0" />
      <div
        className={cn(
          "border-border bg-background/95 text-foreground fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[60] flex flex-col gap-2 rounded-md border px-3 py-2 text-sm font-medium shadow-lg backdrop-blur md:bottom-3 md:left-auto md:right-3 md:w-96",
          warning && !notice && "border-warning/50 text-warning",
        )}
      >
        <div className="flex items-center justify-center gap-2">
          {notice ? (
            <CheckIcon className="size-4 shrink-0" />
          ) : syncing ? (
            <RefreshCwIcon className="size-4 shrink-0 animate-spin" />
          ) : (
            <CloudOffIcon className="size-4 shrink-0" />
          )}
          <span role="status">{message}</span>
          {loadMessage ? (
            <Button
              className="ml-auto"
              onClick={load.retry}
              size="sm"
              type="button"
              variant="outline"
            >
              Retry
            </Button>
          ) : null}
          {notice && undo ? (
            <Button
              className="ml-auto"
              onClick={() => {
                undo();
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              Undo
            </Button>
          ) : null}
          {needsSignIn && isOnline && !unreachable && !notice ? (
            <Button asChild size="sm" variant="outline">
              <a href="/auth/login">Sign in</a>
            </Button>
          ) : null}
          {failed.length && !notice ? (
            <Button
              aria-expanded={showFailed}
              onClick={() => setShowFailed((open) => !open)}
              size="sm"
              type="button"
              variant="outline"
            >
              Review
            </Button>
          ) : null}
        </div>

        {showFailed && failed.length ? (
          <ul className="divide-border max-h-[50svh] divide-y overflow-y-auto">
            {failed.map((mutation) => (
              <li className="flex items-center gap-2 py-2" key={mutation.id}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{describe(mutation)}</span>
                  <span className="text-muted-foreground block text-xs">
                    {mutation.error}
                  </span>
                </span>
                {mutation.skipped ? (
                  <Button
                    onClick={() => void discardMutation(mutation.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    OK
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={() => void retryFailedMutation(mutation.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Retry
                    </Button>
                    <Button
                      onClick={() => {
                        if (window.confirm("Discard this unsaved change?")) {
                          void discardMutation(mutation.id);
                        }
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      Discard
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </>
  );
}

// The first failure among the lists on screen, if any.
function useLoadFailure() {
  const queryClient = useContext(QueryClientContext);
  const message = useSyncExternalStore(
    (onChange) =>
      queryClient
        ?.getQueryCache()
        .subscribe(notifyManager.batchCalls(onChange)) ?? (() => undefined),
    () =>
      queryClient
        ?.getQueryCache()
        .findAll({ type: "active" })
        .find((query) => query.state.status === "error")?.state.error
        ?.message ?? null,
    () => null,
  );

  return {
    message,
    retry: () =>
      void queryClient?.refetchQueries({
        predicate: (query) => query.state.status === "error",
      }),
  };
}

function count(changes: number) {
  return changes === 1 ? "1 change" : `${changes} changes`;
}

function problems(unsaved: number, skipped: number) {
  const parts = [
    unsaved ? `${count(unsaved)} could not be saved` : null,
    skipped ? `${count(skipped)} skipped as out of date` : null,
  ];

  return `${parts.filter(Boolean).join(", ")}.`;
}

function describe({ action, payload, rollbackData, store }: QueuedMutation) {
  if (store !== "transactions") {
    const kind = store.replaceAll("_", " ");
    const name = payload.name || payload.title;
    return name ? `${name} (${kind})` : `${kind} change`;
  }

  if (action === "deleteTransactionAction") {
    const removed = rollbackData as Record<string, unknown> | null;
    return removed
      ? `Delete ${removed.name || removed.type} ${formatCurrency(Number(removed.amount) || 0)}`
      : "Delete a transaction";
  }

  const name = payload.merchant_name || payload.note || payload.type;
  const verb = action === "createTransactionAction" ? "Add" : "Edit";

  return `${verb} ${name} ${formatCurrency(Number(payload.amount) || 0)}`;
}

function subscribeToClientReady() {
  return () => undefined;
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}
