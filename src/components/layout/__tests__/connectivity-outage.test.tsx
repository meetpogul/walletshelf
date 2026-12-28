import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useOutbox } from "@/platform/sync/use-outbox";
import { setSyncState } from "@/platform/sync/sync-state";

import { ConnectivityBar } from "../connectivity-bar";
import { SyncStatus } from "../sync-status";

import type { QueuedMutation } from "@/platform/indexed-db/config";

vi.mock("@/platform/sync/use-outbox", () => ({ useOutbox: vi.fn(() => []) }));
vi.mock("@/platform/sync/use-sync", () => ({
  useSync: () => ({ isOnline: true, needsSignIn: true, unreachable: true }),
}));
vi.mock("@/platform/sync/queue-manager", () => ({
  discardMutation: vi.fn(),
  retryFailedMutation: vi.fn(),
}));

describe("a server that cannot be reached", () => {
  it("is what the bar says, without asking to sign in", () => {
    render(<ConnectivityBar />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Can't reach the server. Showing what's saved on this device.",
    );
    expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  });

  it("counts what is waiting on the device", () => {
    vi.mocked(useOutbox).mockReturnValue([
      { id: "a", status: "pending" } as QueuedMutation,
    ]);
    render(<ConnectivityBar />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Can't reach the server. 1 change saved on this device.",
    );
    vi.mocked(useOutbox).mockReturnValue([]);
  });

  it("never shows as synced", () => {
    setSyncState({ unreachable: true });
    render(<SyncStatus />);

    expect(screen.getByTestId("sync-status-badge")).toHaveTextContent(
      "Not connected",
    );
    setSyncState({ unreachable: false });
  });
});
