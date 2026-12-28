"use client";

import { RefreshCwIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { isNewBuildDeployed } from "@/platform/pwa/new-build";

const CHECK_EVERY_MS = 15 * 60 * 1000;

export function UpdateNotice() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // The dev server renames files on every edit.
    if (process.env.NODE_ENV === "development") return;

    let active = true;
    const check = async () => {
      if (document.visibilityState === "hidden") return;
      if ((await isNewBuildDeployed()) && active) setReady(true);
    };

    void check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!ready) return null;

  return (
    <div
      className="border-primary/40 bg-primary/5 flex items-center gap-3 rounded-lg border px-3 py-2 text-sm"
      role="status"
    >
      <RefreshCwIcon aria-hidden="true" className="size-4 shrink-0" />
      <span className="font-medium">A new version is ready.</span>
      <Button
        className="ml-auto"
        onClick={() => window.location.reload()}
        size="sm"
        type="button"
      >
        Reload
      </Button>
    </div>
  );
}
