import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConnectivityBar } from "../connectivity-bar";

vi.mock("@/platform/sync/queue-manager", () => ({
  discardMutation: vi.fn(),
  retryFailedMutation: vi.fn(),
}));
vi.mock("@/platform/sync/use-outbox", () => ({ useOutbox: () => [] }));
vi.mock("@/platform/sync/use-sync", () => ({
  useSync: () => ({ isOnline: true, syncing: false }),
}));

describe("a failed load", () => {
  it("says what happened and loads again on request", async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("Couldn't load the latest data."))
      .mockResolvedValue("rows");
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    function List() {
      useQuery({ queryKey: ["accounts"], queryFn: load });
      return null;
    }

    render(
      <QueryClientProvider client={client}>
        <List />
        <ConnectivityBar />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText("Couldn't load the latest data."),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    await vi.waitFor(() =>
      expect(screen.queryByRole("status")).not.toBeInTheDocument(),
    );
    expect(load).toHaveBeenCalledTimes(2);
  });
});
