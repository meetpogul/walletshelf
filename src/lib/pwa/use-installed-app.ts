"use client";

import { useEffect, useState } from "react";

const IN_APP =
  "(display-mode: standalone), (display-mode: window-controls-overlay), (display-mode: minimal-ui)";

type RelatedAppsNavigator = Navigator & {
  getInstalledRelatedApps?: () => Promise<unknown[]>;
};

/**
 * Whether this app is installed, asked from a browser tab. The browser only
 * answers for apps the manifest names, and not every browser can: then `false`.
 */
export function useInstalledApp() {
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Inside the installed app there is nothing to open. On a computer it may
    // run with its own title bar, which does not count as "standalone".
    if (window.matchMedia?.(IN_APP).matches) return;

    const found = () => setInstalled(true);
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
