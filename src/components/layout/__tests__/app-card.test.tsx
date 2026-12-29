import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppCard } from "../app-card";

const state = vi.hoisted(() => ({ inApp: false, installed: false }));

vi.mock("next/navigation", () => ({ usePathname: () => "/settings" }));
vi.mock("@/lib/pwa/use-pwa", () => ({
  usePWA: () => ({ isInstallable: false, isStandalone: false, isIOS: false }),
}));
vi.mock("@/lib/pwa/use-installed-app", () => ({
  isInApp: () => state.inApp,
  useInstalledApp: () => state.installed,
}));

const button = (name: string) => screen.queryByRole("button", { name });
const openApp = () => screen.queryByRole("link", { name: "Open app" });

describe("AppCard", () => {
  beforeEach(() => {
    state.inApp = false;
    state.installed = false;
  });
  afterEach(() => vi.restoreAllMocks());

  it("offers to install in a browser without the app", () => {
    render(<AppCard />);

    expect(button("Install app")).toBeInTheDocument();
    expect(openApp()).not.toBeInTheDocument();
    expect(button("Uninstall app")).not.toBeInTheDocument();
  });

  it("offers to open the app in a browser that has it", () => {
    state.installed = true;
    render(<AppCard />);

    expect(openApp()).toBeInTheDocument();
    expect(button("Install app")).not.toBeInTheDocument();
    expect(button("Uninstall app")).not.toBeInTheDocument();
  });

  it("explains how to uninstall from inside the app", () => {
    state.inApp = true;
    vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Linux; Android 16)",
    );
    render(<AppCard />);

    expect(button("Install app")).not.toBeInTheDocument();
    fireEvent.click(button("Uninstall app")!);

    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Press and hold the WalletShelf icon",
    );
  });
});
