import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PwaInstallPrompt } from "../pwa-install-prompt";

const state = vi.hoisted(() => ({
  installed: false,
  pwa: { isInstallable: false, isStandalone: false, isIOS: false },
  path: "/dashboard",
}));

vi.mock("next/navigation", () => ({ usePathname: () => state.path }));
vi.mock("@/lib/pwa/use-pwa", () => ({ usePWA: () => state.pwa }));
vi.mock("@/lib/pwa/use-installed-app", () => ({
  useInstalledApp: () => state.installed,
}));

const install = () => screen.queryByRole("button", { name: "Install App" });
const openApp = () => screen.queryByRole("link", { name: "Open app" });

describe("PwaInstallPrompt", () => {
  beforeEach(() => {
    state.installed = false;
    state.pwa = { isInstallable: false, isStandalone: false, isIOS: false };
    state.path = "/dashboard";
  });

  it("offers to install when the browser can", () => {
    state.pwa.isInstallable = true;
    render(<PwaInstallPrompt variant="header" />);

    expect(install()).toBeInTheDocument();
    expect(openApp()).not.toBeInTheDocument();
  });

  it("offers to open the app instead once it is installed", () => {
    state.installed = true;
    state.pwa.isInstallable = true;
    render(<PwaInstallPrompt variant="header" />);

    expect(openApp()).toHaveAttribute("href", "/dashboard");
    expect(install()).not.toBeInTheDocument();
  });

  it("opens the app itself from the landing page", () => {
    state.installed = true;
    state.path = "/";
    render(<PwaInstallPrompt variant="button" />);

    expect(openApp()).toHaveAttribute("href", "/dashboard");
  });

  it("offers the steps in the header on an iPhone", () => {
    state.pwa.isIOS = true;
    render(<PwaInstallPrompt variant="header" />);

    expect(install()).toBeInTheDocument();
  });

  it("shows nothing in the header when there is nothing to offer", () => {
    const { container } = render(<PwaInstallPrompt variant="header" />);

    expect(container).toBeEmptyDOMElement();
  });
});
