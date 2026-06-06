/**
 * Platform detection utility.
 *
 * Detects whether the app is running as:
 * - "web" — standard browser
 * - "pwa" — installed PWA (standalone mode)
 * - "android" — Capacitor on Android
 * - "ios" — Capacitor on iOS
 *
 * Lazy-imports Capacitor to avoid bundling it in web builds.
 */

export type Platform = "android" | "ios" | "pwa" | "web";

let cachedPlatform: Platform | undefined;

export function getPlatform(): Platform {
  if (cachedPlatform) return cachedPlatform;

  if (typeof window === "undefined") {
    cachedPlatform = "web";
    return cachedPlatform;
  }

  // Check for Capacitor native bridge
  const win = window as Window & {
    Capacitor?: { getPlatform: () => string; isNativePlatform: () => boolean };
  };

  if (win.Capacitor?.isNativePlatform()) {
    cachedPlatform = win.Capacitor.getPlatform() as "android" | "ios";
    return cachedPlatform;
  }

  // Check for installed PWA
  if (window.matchMedia("(display-mode: standalone)").matches) {
    cachedPlatform = "pwa";
    return cachedPlatform;
  }

  cachedPlatform = "web";
  return cachedPlatform;
}

export function isNative(): boolean {
  const p = getPlatform();
  return p === "android" || p === "ios";
}

export function isMobileApp(): boolean {
  const p = getPlatform();
  return p === "android" || p === "ios" || p === "pwa";
}
