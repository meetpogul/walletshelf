import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import { useIndexedListQuery } from "../use-indexed-query";

vi.mock("@/platform/indexed-db/crud", () => ({
  readAll: vi.fn().mockResolvedValue([{ id: "cached" }]),
  readOne: vi.fn(),
  upsertMany: vi.fn(),
  writeAll: vi.fn(),
}));

describe("useIndexedListQuery", () => {
  it("shows the device copy, then asks the server even though it is new to memory", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('[{"id":"server"}]')),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 60_000 } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () =>
        useIndexedListQuery({
          queryKey: ["accounts"],
          store: "accounts",
          url: "/api/accounts",
        }),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current.data).toEqual([{ id: "server" }]),
    );
    expect(fetch).toHaveBeenCalledWith("/api/accounts");
  });
});
