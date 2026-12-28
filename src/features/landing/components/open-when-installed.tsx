"use client";

import { useEffect } from "react";

import { usePWA } from "@/lib/pwa/use-pwa";
import { APP_ROUTES } from "@/shared/constants/routes";

// An installed copy goes straight to the app, including one installed when
// "/" was still its start page.
export function OpenWhenInstalled() {
  const { isStandalone } = usePWA();

  useEffect(() => {
    if (isStandalone) window.location.replace(APP_ROUTES.dashboard);
  }, [isStandalone]);

  return null;
}
