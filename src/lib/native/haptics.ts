/**
 * Haptic feedback utilities for native platforms.
 *
 * Provides light tap, success, and error haptic patterns.
 * No-ops silently on web/PWA where haptics aren't available.
 *
 * Capacitor packages are dynamically imported so they don't
 * bloat the web bundle if not installed.
 */

import { isNative } from "./platform";

export async function tapHaptic(): Promise<void> {
  if (!isNative()) return;

  try {
    const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Capacitor haptics not installed — skip silently
  }
}

export async function successHaptic(): Promise<void> {
  if (!isNative()) return;

  try {
    const { Haptics, NotificationType } = await import("@capacitor/haptics");
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Skip silently
  }
}

export async function errorHaptic(): Promise<void> {
  if (!isNative()) return;

  try {
    const { Haptics, NotificationType } = await import("@capacitor/haptics");
    await Haptics.notification({ type: NotificationType.Error });
  } catch {
    // Skip silently
  }
}
