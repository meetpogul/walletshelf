import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { discardMutation } from "@/platform/sync/queue-manager";
import { useOutbox } from "@/platform/sync/use-outbox";

import { ConnectivityBar } from "../connectivity-bar";

import type { QueuedMutation } from "@/platform/indexed-db/config";

vi.mock("@/platform/sync/use-outbox", () => ({ useOutbox: vi.fn() }));
vi.mock("@/platform/sync/use-sync", () => ({
  useSync: () => ({ isOnline: true }),
}));
vi.mock("@/platform/sync/queue-manager", () => ({
  discardMutation: vi.fn(),
  retryFailedMutation: vi.fn(),
}));

function entry(changes: Partial<QueuedMutation>) {
  return {
    id: "a",
    action: "updateTransactionAction",
    error: "Not applied: a newer change to it was already saved.",
    payload: { merchant_name: "Cafe", amount: "501" },
    rollbackData: null,
    status: "failed",
    store: "transactions",
    ...changes,
  } as QueuedMutation;
}

function review(...entries: QueuedMutation[]) {
  vi.mocked(useOutbox).mockReturnValue(entries);
  render(<ConnectivityBar />);
  fireEvent.click(screen.getByRole("button", { name: "Review" }));
}

describe("ConnectivityBar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("says which change was skipped and only asks to acknowledge it", () => {
    review(entry({ skipped: true }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "1 change skipped as out of date.",
    );
    expect(screen.getByText(/Edit Cafe/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "OK" }));

    expect(discardMutation).toHaveBeenCalledWith("a");
  });

  it.each([
    [
      "a deletion",
      {
        action: "deleteTransactionAction",
        rollbackData: { name: "Rent", type: "expense", amount: 9000 },
      },
      /Delete Rent/,
    ],
    [
      "another feature",
      { store: "accounts", payload: { name: "Savings" } },
      "Savings (accounts)",
    ],
  ])("names %s", (_, changes, name) => {
    review(entry({ ...changes, skipped: true }));

    expect(screen.getByText(name)).toBeInTheDocument();
  });

  it("counts skipped and unsaved changes apart", () => {
    review(entry({ skipped: true }), entry({ id: "b", error: "Name taken" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "1 change could not be saved, 1 change skipped as out of date.",
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
