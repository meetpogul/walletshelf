"use client";

import { useSyncExternalStore } from "react";
import { CloudOffIcon, RefreshCwIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { useSync } from "@/platform/sync/use-sync";

export function ConnectivityBar() {
  const mounted = useSyncExternalStore(
    subscribeToClientReady,
    getClientSnapshot,
    getServerSnapshot,
  );

  const { isOnline, pendingCount, syncing } = useSync();

  if (!mounted || (isOnline && pendingCount === 0)) {
    return null;
  }

  return (
    <div
      className={cn(
        "border-border bg-background/95 text-foreground fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[60] flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium shadow-lg backdrop-blur md:bottom-3 md:left-auto md:right-3 md:w-auto",
        !isOnline && "border-amber-500/40 bg-amber-500/10 text-amber-700",
      )}
      role="status"
    >
      {syncing ? (
        <RefreshCwIcon className="size-4 animate-spin" />
      ) : (
        <CloudOffIcon className="size-4" />
      )}
      <span>
        {!isOnline
          ? "Offline. Changes will sync when online."
          : syncing
            ? "Syncing changes..."
            : `${pendingCount} pending changes`}
      </span>
    </div>
  );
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
