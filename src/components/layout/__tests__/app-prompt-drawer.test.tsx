import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppPromptDrawer } from "../app-prompt-drawer";

const app = vi.hoisted(() => ({
  installed: true,
  path: "/dashboard",
  pwa: { isInstallable: false, isStandalone: false, isIOS: false },
  prompt: vi.fn(),
}));

vi.mock("@/lib/pwa/use-installed-app", () => ({
  useInstalledApp: () => app.installed,
}));
vi.mock("@/lib/pwa/use-pwa", () => ({ usePWA: () => app.pwa }));
vi.mock("@/platform/pwa/install", () => ({ promptInstall: app.prompt }));
vi.mock("next/navigation", () => ({ usePathname: () => app.path }));

const link = () => screen.queryByRole("link", { name: "Open app" });
const install = () => screen.queryByRole("button", { name: "Install app" });
const asked = () => screen.queryByRole("dialog");

describe("AppPromptDrawer", () => {
  beforeEach(() => {
    app.installed = true;
    app.path = "/dashboard";
    app.pwa = { isInstallable: false, isStandalone: false, isIOS: false };
    app.prompt.mockReset().mockResolvedValue({ available: true });
    document.cookie = "ws-app-asked=; path=/; max-age=0";
  });

  it.each(["/dashboard", "/auth/login", "/settings"])(
    "offers %s in the installed app, in a new window",
    (path) => {
      app.path = path;
      render(<AppPromptDrawer />);

      expect(link()).toHaveAttribute("href", path);
      expect(link()).toHaveAttribute("target", "_blank");
    },
  );

  it.each(["/", "/privacy", "/terms"])("does not ask on %s", (path) => {
    app.path = path;
    render(<AppPromptDrawer />);

    expect(asked()).toBeNull();
  });

  it("offers to install where the browser can", async () => {
    app.installed = false;
    app.pwa.isInstallable = true;
    render(<AppPromptDrawer />);

    fireEvent.click(install()!);

    expect(app.prompt).toHaveBeenCalled();
    await waitFor(() => expect(document.cookie).toContain("ws-app-asked=1"));
  });

  it("gives the steps on an iPhone, which has no install button", () => {
    app.installed = false;
    app.pwa.isIOS = true;
    render(<AppPromptDrawer />);

    expect(asked()).toHaveTextContent("Add to Home Screen");
    expect(install()).toBeNull();
  });

  it("says nothing where there is nothing to offer", () => {
    app.installed = false;
    render(<AppPromptDrawer />);

    expect(asked()).toBeNull();
  });

  it("never asks inside the app", () => {
    app.installed = false;
    app.pwa = { isInstallable: true, isStandalone: true, isIOS: true };
    render(<AppPromptDrawer />);

    expect(asked()).toBeNull();
  });

  it("is not asked again after Continue here", () => {
    const { unmount } = render(<AppPromptDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Continue here" }));
    unmount();
    render(<AppPromptDrawer />);

    expect(document.cookie).toContain("ws-app-asked=1");
    expect(asked()).toBeNull();
  });

  it("remembers that the app was asked for", async () => {
    render(<AppPromptDrawer />);

    fireEvent.click(link()!);

    await waitFor(() => expect(document.cookie).toContain("ws-app-asked=1"));
  });
});
