/**
 * Native keyboard handling for Capacitor.
 *
 * Sets a CSS custom property `--keyboard-height` on the document body
 * so the bottom navigation and form elements can adjust when the
 * software keyboard appears on mobile.
 *
 * No-ops on web/PWA where the keyboard is managed by the browser.
 */

import { isNative } from "./platform";

export async function initKeyboard(): Promise<void> {
  if (!isNative()) return;

  try {
    const { Keyboard } = await import("@capacitor/keyboard");

    await Keyboard.addListener("keyboardWillShow", (info) => {
      document.body.style.setProperty(
        "--keyboard-height",
        `${info.keyboardHeight}px`,
      );
      document.body.classList.add("keyboard-open");
    });

    await Keyboard.addListener("keyboardWillHide", () => {
      document.body.style.setProperty("--keyboard-height", "0px");
      document.body.classList.remove("keyboard-open");
    });
  } catch {
    // Capacitor keyboard not installed — skip silently
  }
}
