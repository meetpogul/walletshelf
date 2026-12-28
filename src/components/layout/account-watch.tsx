"use client";

import { useEffect } from "react";

import { readDeviceUserId } from "@/platform/supabase/device-user";

/**
 * All tabs share one sign-in. A tab left showing one account would otherwise act
 * on whichever account another tab signed in to since, so it starts again.
 */
export function AccountWatch({
  reload = () => window.location.reload(),
}: {
  reload?: () => void;
}) {
  useEffect(() => {
    // Who was signed in when this tab was last left.
    let seen: string | null | undefined;

    const leave = () => {
      seen = readDeviceUserId();
    };
    const comeBack = () => {
      // The sign-in pages say so themselves; reloading would jump away silently.
      if (window.location.pathname.startsWith("/auth")) return;
      if (seen !== undefined && readDeviceUserId() !== seen) reload();
    };
    const changed = () =>
      document.visibilityState === "hidden" ? leave() : comeBack();

    window.addEventListener("blur", leave);
    window.addEventListener("focus", comeBack);
    document.addEventListener("visibilitychange", changed);

    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", comeBack);
      document.removeEventListener("visibilitychange", changed);
    };
  }, [reload]);

  return null;
}
