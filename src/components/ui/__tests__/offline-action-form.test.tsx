import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OfflineActionForm } from "../offline-action-form";

vi.mock("@/platform/sync/queue-manager", () => ({ enqueueMutation: vi.fn() }));
vi.mock("@/lib/native/haptics", () => ({
  errorHaptic: vi.fn(),
  successHaptic: vi.fn(),
}));
vi.mock("@/platform/sync/sync-state", () => ({ announce: vi.fn() }));

describe("OfflineActionForm", () => {
  it("refreshes the listed data once the server accepts the change", async () => {
    const client = new QueryClient();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const action = vi.fn().mockResolvedValue(undefined);

    render(
      <QueryClientProvider client={client}>
        <OfflineActionForm
          action={action}
          actionName="removeThing"
          invalidateKeys={[["things"], ["dashboard"]]}
          store="things"
        >
          <button type="submit">Remove</button>
        </OfflineActionForm>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] }),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["things"] });
    expect(action).toHaveBeenCalledTimes(1);
  });
});
