"use client";

/**
 * Safely triggers haptic feedback (vibration) on supported mobile devices.
 * Fails silently if the vibration API is unsupported (e.g. iOS Safari, desktop).
 */
export function triggerHaptic(pattern: number | number[] = 20) {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Fail silently on unsupported configurations
    }
  }
}
