import { afterEach, describe, expect, it, vi } from "vitest";

import { appLink } from "../app-link";

const on = (userAgent: string) => {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(userAgent);
  vi.stubGlobal("location", {
    host: "app.example",
    origin: "https://app.example",
    protocol: "https:",
  });
};

describe("appLink", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("asks for a new window on a computer", () => {
    on("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");

    expect(appLink("/dashboard")).toEqual({
      href: "/dashboard",
      rel: "noopener",
      target: "_blank",
    });
  });

  it("uses an intent link on Android, falling back to the same page", () => {
    on("Mozilla/5.0 (Linux; Android 16)");

    expect(appLink("/auth/update-password?token_hash=abc#x")).toEqual({
      href:
        "intent://app.example/auth/update-password?token_hash=abc#Intent;scheme=https;" +
        "action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;" +
        "S.browser_fallback_url=https%3A%2F%2Fapp.example%2Fauth%2Fupdate-password%3Ftoken_hash%3Dabc;end",
    });
  });
});
