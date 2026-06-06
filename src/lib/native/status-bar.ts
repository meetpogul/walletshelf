/**
 * Native status bar configuration.
 * Sets dark theme styling on Android/iOS.
 * No-ops on web/PWA.
 */

import { isNative } from "./platform";

export async function initStatusBar(): Promise<void> {
  if (!isNative()) return;

  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: "#0d1117" });
  } catch {
    // Capacitor status bar not installed — skip silently
  }
}

export async function setStatusBarLight(): Promise<void> {
  if (!isNative()) return;

  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    // Skip silently
  }
}
