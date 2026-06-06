/**
 * Native platform initialization barrel.
 *
 * Call `initNativePlatform()` once on app mount to set up
 * status bar, keyboard, and other native integrations.
 */

export { getPlatform, isNative, isMobileApp } from "./platform";
export { tapHaptic, successHaptic, errorHaptic } from "./haptics";
export { initStatusBar } from "./status-bar";
export { addNetworkListener, getNetworkStatus } from "./network";
export { initKeyboard } from "./keyboard";

import { isNative } from "./platform";
import { initStatusBar } from "./status-bar";
import { initKeyboard } from "./keyboard";

/**
 * One-call initialization for all native platform features.
 * Safe to call on web — no-ops if not running in Capacitor.
 */
export async function initNativePlatform(): Promise<void> {
  if (!isNative()) return;

  await Promise.allSettled([initStatusBar(), initKeyboard()]);
}
