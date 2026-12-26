"use client";

import { useState, useSyncExternalStore } from "react";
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
  const { isOnline, needsSignIn, notice, syncing, undo } = useSync();
  const outbox = useOutbox();
  const [showFailed, setShowFailed] = useState(false);

  const failed = outbox.filter((mutation) => mutation.status === "failed");
  const waiting = outbox.filter(
    (mutation) => mutation.status !== "failed" && mutation.status !== "applied",
  ).length;

  if (
    !mounted ||
    (isOnline && !needsSignIn && !notice && !waiting && !failed.length)
  ) {
    return null;
  }

  const warning = !isOnline || needsSignIn || failed.length > 0;
  const message = notice
    ? notice
    : !isOnline
      ? waiting
        ? `Offline. ${count(waiting)} saved on this device.`
        : "Offline. New entries are saved on this device."
      : needsSignIn
        ? "Sign in again to sync your changes."
        : failed.length
          ? `${count(failed.length)} could not be saved.`
          : syncing
            ? "Syncing changes..."
            : `${count(waiting)} waiting to sync.`;

  return (
    <div
      className={cn(
        "border-border bg-background/95 text-foreground fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[60] flex flex-col gap-2 rounded-md border px-3 py-2 text-sm font-medium shadow-lg backdrop-blur md:bottom-3 md:left-auto md:right-3 md:w-96",
        warning &&
          !notice &&
          "border-amber-600/50 text-amber-800 dark:text-amber-300",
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
        {needsSignIn && isOnline && !notice ? (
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
        <ul className="divide-border max-h-52 divide-y overflow-y-auto">
          {failed.map((mutation) => (
            <li className="flex items-center gap-2 py-2" key={mutation.id}>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{describe(mutation)}</span>
                <span className="text-muted-foreground block text-xs">
                  {mutation.error}
                </span>
              </span>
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
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function count(changes: number) {
  return changes === 1 ? "1 change" : `${changes} changes`;
}

function describe({ action, payload, store }: QueuedMutation) {
  if (store !== "transactions") {
    return `${store.replaceAll("_", " ")} change`;
  }
  if (action === "deleteTransactionAction") {
    return "Delete a transaction";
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
