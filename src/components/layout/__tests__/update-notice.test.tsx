import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const RUNNING = "/_next/static/chunks/old.js";

function serve(assets: string[]) {
  const fetch = vi.fn(async () => Response.json({ assets }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

// A fresh copy each time, as a new tab would have.
async function renderNotice() {
  const { UpdateNotice } = await import("../update-notice");
  render(<UpdateNotice />);
}

const reload = () => screen.findByRole("button", { name: "Reload" });

describe("UpdateNotice", () => {
  const script = document.createElement("script");
  script.src = RUNNING;
  document.body.appendChild(script);

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("offers a reload when the running files are gone from the server", async () => {
    serve(["/_next/static/chunks/new.js"]);

    await renderNotice();

    expect(await reload()).toBeInTheDocument();
  });

  it("offers a reload when a deploy changes files this tab never loaded", async () => {
    const first = serve([RUNNING, "/_next/static/a/_buildManifest.js"]);
    await renderNotice();
    await waitFor(() => expect(first).toHaveBeenCalled());
    expect(screen.queryByRole("status")).toBeNull();

    serve([RUNNING, "/_next/static/b/_buildManifest.js"]);
    window.dispatchEvent(new Event("online"));

    expect(await reload()).toBeInTheDocument();
  });

  it.each([
    ["the build is unchanged", [RUNNING]],
    ["the list is empty", []],
  ])("stays quiet when %s", async (_case, assets) => {
    const fetch = serve(assets);

    await renderNotice();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("stays quiet when there is no network", async () => {
    const fetch = vi.fn(async () => Promise.reject(new TypeError("offline")));
    vi.stubGlobal("fetch", fetch);

    await renderNotice();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByRole("status")).toBeNull();
  });
});
