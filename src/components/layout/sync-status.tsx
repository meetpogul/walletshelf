"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useOutbox } from "@/platform/sync/use-outbox";
import {
  getServerSyncState,
  getSyncState,
  subscribeToSyncState,
} from "@/platform/sync/sync-state";

export function SyncStatus() {
  const [isOnline, setIsOnline] = React.useState(true);
  const { unreachable } = React.useSyncExternalStore(
    subscribeToSyncState,
    getSyncState,
    getServerSyncState,
  );
  // A change skipped for a newer one is told in the bar; nothing waits to send.
  const unsynced = useOutbox().filter(
    (mutation) => mutation.status !== "applied" && !mutation.skipped,
  );
  const failed = unsynced.some((mutation) => mutation.status === "failed");
  const label = !isOnline
    ? "Offline"
    : unreachable
      ? "Not connected"
      : failed
        ? "Not synced"
        : unsynced.length
          ? `${unsynced.length} to sync`
          : "Synced";
  const healthy = isOnline && !unreachable && unsynced.length === 0;

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold border select-none transition-colors duration-300",
        healthy
          ? "bg-positive/10 border-positive/20 text-positive"
          : "bg-warning/10 border-warning/20 text-warning",
      )}
      data-testid="sync-status-badge"
    >
      <span
        className={cn(
          "size-1.5 rounded-full shrink-0",
          healthy ? "bg-positive" : "bg-warning animate-pulse",
        )}
        data-testid="sync-status-dot"
      />
      <span>{label}</span>
    </div>
  );
}
