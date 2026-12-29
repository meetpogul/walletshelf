import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import { useIndexedListQuery } from "../use-indexed-query";

const device = vi.hoisted(() => ({
  rows: [] as { id: string }[],
  lastSyncedAt: null as string | null,
  order: undefined as string[] | undefined,
}));

vi.mock("@/platform/indexed-db/crud", () => ({
  getSyncMeta: vi.fn(async () => ({
    lastSyncedAt: device.lastSyncedAt,
    order: device.order,
  })),
  setSyncMeta: vi.fn(),
  readAll: vi.fn(async () => device.rows),
  readOne: vi.fn(),
  upsertMany: vi.fn(),
  writeAll: vi.fn(),
}));

function renderAccounts() {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return renderHook(
    () =>
      useIndexedListQuery({
        queryKey: ["accounts"],
        store: "accounts",
        url: "/api/accounts",
      }),
    { wrapper },
  );
}

function goOffline() {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
  );
}

describe("useIndexedListQuery", () => {
  beforeEach(() => {
    device.rows = [];
    device.lastSyncedAt = null;
    device.order = undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response('[{"id":"server"}]')),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the device copy, then asks the server even though it is new to memory", async () => {
    device.rows = [{ id: "cached" }];

    const { result } = renderAccounts();

    await waitFor(() =>
      expect(result.current.data).toEqual([{ id: "server" }]),
    );
    expect(fetch).toHaveBeenCalledWith("/api/accounts", expect.anything());
  });

  it("shows the device copy in the order the server last sent", async () => {
    device.rows = [{ id: "a" }, { id: "added" }, { id: "b" }];
    device.order = ["b", "a"];
    goOffline();

    const { result } = renderAccounts();

    await waitFor(() =>
      expect(result.current.data).toEqual([
        { id: "b" },
        { id: "a" },
        { id: "added" },
      ]),
    );
  });

  it("treats a downloaded empty list as an answer when offline", async () => {
    device.lastSyncedAt = "2026-01-01T00:00:00.000Z";
    goOffline();

    const { result } = renderAccounts();

    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.needsInternet).toBe(false);
  });

  it("asks for internet, not a spinner, when nothing was ever saved", async () => {
    goOffline();

    const { result } = renderAccounts();

    await waitFor(() => expect(result.current.needsInternet).toBe(true));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });
});
