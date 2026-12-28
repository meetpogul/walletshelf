"use client";

import { useEffect, useState } from "react";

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
    // Inside the installed app there is nothing to open.
    if (window.matchMedia?.("(display-mode: standalone)").matches) return;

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
