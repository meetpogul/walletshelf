"use client";

import { useState, useEffect } from "react";
import {
  getDeferredInstallPrompt,
  listenForInstallPrompt,
} from "@/platform/pwa/install";

export function usePWA() {
  const [isStandalone] = useState(() => getIsStandalone());
  const [isIOS] = useState(() => getIsIOS());
  const [isInstallable, setIsInstallable] = useState(() =>
    Boolean(getDeferredInstallPrompt()),
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandalone) return;

    const cleanup = listenForInstallPrompt(() => {
      setIsInstallable(true);
    });

    return cleanup;
  }, [isStandalone]);

  return { isInstallable, isStandalone, isIOS };
}

function getIsStandalone() {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    (window.matchMedia
      ? window.matchMedia("(display-mode: standalone)").matches
      : false) ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window.navigator as any).standalone === true
  );
}

function getIsIOS() {
  if (typeof window === "undefined") {
    return false;
  }

  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}
