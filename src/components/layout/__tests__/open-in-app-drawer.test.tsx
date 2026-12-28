import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OpenInAppDrawer } from "../open-in-app-drawer";

const app = vi.hoisted(() => ({ installed: true, path: "/dashboard" }));

vi.mock("@/lib/pwa/use-installed-app", () => ({
  useInstalledApp: () => app.installed,
}));
vi.mock("next/navigation", () => ({ usePathname: () => app.path }));

const link = () => screen.queryByRole("link", { name: "Open app" });

describe("OpenInAppDrawer", () => {
  beforeEach(() => {
    app.installed = true;
    app.path = "/dashboard";
    document.cookie = "ws-app-asked=; path=/; max-age=0";
  });

  it.each(["/dashboard", "/auth/login", "/settings"])(
    "offers %s in the installed app, in a new window",
    (path) => {
      app.path = path;
      render(<OpenInAppDrawer />);

      expect(link()).toHaveAttribute("href", path);
      expect(link()).toHaveAttribute("target", "_blank");
    },
  );

  it.each(["/", "/privacy", "/terms"])("does not ask on %s", (path) => {
    app.path = path;
    render(<OpenInAppDrawer />);

    expect(link()).toBeNull();
  });

  it("says nothing without the app", () => {
    app.installed = false;
    render(<OpenInAppDrawer />);

    expect(link()).toBeNull();
  });

  it("is not asked again that day after Continue here", () => {
    const { unmount } = render(<OpenInAppDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "Continue here" }));
    unmount();
    render(<OpenInAppDrawer />);

    expect(document.cookie).toContain("ws-app-asked=1");
    expect(link()).toBeNull();
  });

  it("remembers that the app was asked for", async () => {
    render(<OpenInAppDrawer />);

    fireEvent.click(link()!);

    await waitFor(() => expect(document.cookie).toContain("ws-app-asked=1"));
  });
});
