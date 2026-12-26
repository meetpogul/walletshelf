"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useOutbox } from "@/platform/sync/use-outbox";

export function SyncStatus() {
  const [isOnline, setIsOnline] = React.useState(true);
  const unsynced = useOutbox().filter(
    (mutation) => mutation.status !== "applied",
  );
  const failed = unsynced.some((mutation) => mutation.status === "failed");
  const label = !isOnline
    ? "Offline"
    : failed
      ? "Not synced"
      : unsynced.length
        ? `${unsynced.length} to sync`
        : "Synced";
  const healthy = isOnline && unsynced.length === 0;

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
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-400"
          : "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-400",
      )}
      data-testid="sync-status-badge"
    >
      <span
        className={cn(
          "size-1.5 rounded-full shrink-0",
          healthy ? "bg-emerald-500" : "bg-amber-500 animate-pulse",
        )}
        data-testid="sync-status-dot"
      />
      <span>{label}</span>
    </div>
  );
}
