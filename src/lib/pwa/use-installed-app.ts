"use client";

import { useEffect, useState } from "react";

const IN_APP =
  "(display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui)";

/** Whether this is the installed app and not a browser tab. Browser only. */
export function isInApp() {
  return (
    Boolean(window.matchMedia?.(IN_APP).matches) ||
    // How an iPhone says it was opened from the home screen.
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

type RelatedAppsNavigator = Navigator & {
  getInstalledRelatedApps?: () => Promise<unknown[]>;
};

// Every page builds its own header. Remembering the answer lets the next one
// show the button at once, so it does not blink on each change of page.
const haveApp = new WeakSet<Navigator>();

/**
 * Whether this app is installed, asked from a browser tab. The browser only
 * answers for apps the manifest names, and not every browser can: then `false`.
 */
export function useInstalledApp() {
  const [installed, setInstalled] = useState(
    () => typeof window !== "undefined" && haveApp.has(navigator),
  );

  useEffect(() => {
    // Inside the installed app there is nothing to open. On a computer it may
    // run with its own title bar, which does not count as "standalone".
    if (isInApp()) return;

    const found = () => {
      haveApp.add(navigator);
      setInstalled(true);
    };
    (navigator as RelatedAppsNavigator).getInstalledRelatedApps?.().then(
      (apps) => {
        if (apps.length > 0) found();
      },
      () => {},
    );

    window.addEventListener("appinstalled", found);
    return () => window.removeEventListener("appinstalled", found);
  }, []);

  return installed;
}
