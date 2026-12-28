import { renderHook, waitFor } from "@testing-library/react";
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
});
