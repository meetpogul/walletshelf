import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LandingPage } from "../landing-page";

const pwa = vi.hoisted(() => ({
  state: { isInstallable: false, isStandalone: false, isIOS: false },
  prompt: vi.fn(),
}));

vi.mock("@/lib/pwa/use-pwa", () => ({ usePWA: () => pwa.state }));
vi.mock("@/platform/pwa/install", () => ({ promptInstall: pwa.prompt }));

const replace = vi.fn();

beforeEach(() => {
  pwa.state = { isInstallable: false, isStandalone: false, isIOS: false };
  pwa.prompt.mockReset().mockResolvedValue({ available: false });
  replace.mockReset();
  vi.stubGlobal("location", { ...window.location, replace });
});

describe("landing page", () => {
  it("opens the installed app in its own window", async () => {
    const installed = vi.fn().mockResolvedValue([{ platform: "webapp" }]);
    vi.stubGlobal("navigator", { getInstalledRelatedApps: installed });
    render(<LandingPage />);

    for (const link of await screen.findAllByRole("link", {
      name: "Open app",
    })) {
      expect(link).toHaveAttribute("href", "/dashboard");
      expect(link).toHaveAttribute("target", "_blank");
    }
    expect(screen.queryByRole("button", { name: "Install app" })).toBeNull();
    vi.unstubAllGlobals();
  });

  it("offers to open the web app or sign in", () => {
    render(<LandingPage />);

    for (const link of screen.getAllByRole("link", { name: "Open web app" })) {
      expect(link).toHaveAttribute("href", "/dashboard");
    }
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/auth/login",
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("explains how to install when the browser cannot do it itself", async () => {
    render(<LandingPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Install app" })[0]);

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Open your browser menu",
    );
  });

  it("gives the Safari steps on an iPhone", async () => {
    pwa.state.isIOS = true;
    render(<LandingPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Install app" })[0]);

    expect(await screen.findByRole("dialog")).toHaveTextContent("Share button");
    expect(pwa.prompt).not.toHaveBeenCalled();
  });

  it("uses the browser's own install prompt when there is one", async () => {
    pwa.prompt.mockResolvedValue({ available: true, outcome: "accepted" });
    render(<LandingPage />);

    fireEvent.click(screen.getAllByRole("button", { name: "Install app" })[0]);
    await vi.waitFor(() => expect(pwa.prompt).toHaveBeenCalled());

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes straight to the app when it is installed", () => {
    pwa.state.isStandalone = true;
    render(<LandingPage />);

    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("shows the figure for the example slice picked", () => {
    render(<LandingPage />);
    const figure = screen.getByRole("figure");
    const rent = within(figure).getByRole("button", { name: /Rent/ });

    fireEvent.click(rent);
    expect(rent).toHaveAttribute("aria-pressed", "true");
    expect(within(figure).getAllByText("Rent")).toHaveLength(2);

    fireEvent.click(rent);
    expect(within(figure).getByText("Money in")).toBeVisible();
  });

  it("closes with a copyright line and links to each section", () => {
    render(<LandingPage />);
    const footer = screen.getByRole("contentinfo");

    expect(footer).toHaveTextContent(
      `© ${new Date().getFullYear()} WalletShelf. All rights reserved.`,
    );
    expect(
      within(footer).getByRole("link", { name: "Features" }),
    ).toHaveAttribute("href", "#features");
    expect(document.getElementById("features")).not.toBeNull();
  });
});
