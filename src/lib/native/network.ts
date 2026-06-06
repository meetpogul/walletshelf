/**
 * Enhanced network detection.
 *
 * Uses Capacitor's Network plugin on native (more reliable than
 * navigator.onLine) and falls back to browser events on web.
 */

import { isNative } from "./platform";

type NetworkChangeCallback = (connected: boolean) => void;

export async function addNetworkListener(
  onChange: NetworkChangeCallback,
): Promise<() => void> {
  if (!isNative()) {
    // Browser fallback
    const handleOnline = () => onChange(true);
    const handleOffline = () => onChange(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }

  try {
    const { Network } = await import("@capacitor/network");
    const handle = await Network.addListener(
      "networkStatusChange",
      (status) => {
        onChange(status.connected);
      },
    );

    return () => {
      handle.remove();
    };
  } catch {
    // Fallback if Network plugin not installed
    const handleOnline = () => onChange(true);
    const handleOffline = () => onChange(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }
}

export async function getNetworkStatus(): Promise<boolean> {
  if (!isNative()) {
    return typeof navigator !== "undefined" ? navigator.onLine : true;
  }

  try {
    const { Network } = await import("@capacitor/network");
    const status = await Network.getStatus();
    return status.connected;
  } catch {
    return typeof navigator !== "undefined" ? navigator.onLine : true;
  }
}
