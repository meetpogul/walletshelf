import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useInstalledApp } from "../use-installed-app";

const asked = vi.fn().mockResolvedValue([{ platform: "webapp" }]);
const runningAsApp = (value: boolean) => {
  vi.stubGlobal("navigator", { getInstalledRelatedApps: asked });
  vi.stubGlobal("matchMedia", () => ({ matches: value }));
};

describe("useInstalledApp", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    asked.mockClear();
    window.localStorage.clear();
  });

  it("reports an installed app from a browser tab", async () => {
    runningAsApp(false);
    const { result } = renderHook(() => useInstalledApp());

    await waitFor(() => expect(result.current).toBe(true));
  });

  it("does not even ask inside the installed app", () => {
    runningAsApp(true);
    const { result } = renderHook(() => useInstalledApp());

    expect(result.current).toBe(false);
    expect(asked).not.toHaveBeenCalled();
  });

  it("knows from the app having run here when the browser cannot say", async () => {
    runningAsApp(true);
    renderHook(() => useInstalledApp()).unmount();

    runningAsApp(false);
    asked.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useInstalledApp());

    await waitFor(() => expect(result.current).toBe(true));
  });

  // Last: the offer to install is remembered for the rest of this file.
  it("forgets once the browser offers to install it again", async () => {
    window.localStorage.setItem("ws-app-installed", "1");
    runningAsApp(false);
    asked.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useInstalledApp());
    await waitFor(() => expect(result.current).toBe(true));

    act(() => {
      window.dispatchEvent(new Event("beforeinstallprompt"));
    });

    expect(result.current).toBe(false);
    expect(window.localStorage.getItem("ws-app-installed")).toBeNull();
  });
});
