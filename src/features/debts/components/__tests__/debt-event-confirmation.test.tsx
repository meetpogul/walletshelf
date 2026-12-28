import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DebtEventPanel } from "../debt-event-panel";
import { getSyncState } from "@/platform/sync/sync-state";
import { renderWithQueryClient } from "@/test/render-with-query-client";

const { record } = vi.hoisted(() => ({ record: vi.fn() }));

vi.mock("@/features/debts/server/actions", () => ({
  recordDebtEventAction: record,
}));
vi.mock("@/features/debts/hooks/use-debts", () => ({
  useDebtEvents: () => ({ data: [], isLoading: false }),
}));

const debt = {
  amount: 1000,
  created_at: "created",
  due_date: null,
  id: "4b7c7f0e-9d53-4d0a-9a55-1d2f6c0a1b11",
  is_settled: false,
  note: null,
  person_name: "Friend",
  settled_at: null,
  type: "they_owe" as const,
  updated_at: "updated",
  user_id: "user-1",
};

const accounts = [
  {
    balance: 5000,
    color: null,
    created_at: "created",
    deleted_at: null,
    icon: null,
    id: "0d9f3a52-6b1e-4f0a-8c2d-7e5a1b3c4d22",
    is_active: true,
    is_default: true,
    name: "Main account",
    type: "bank" as const,
    updated_at: "updated",
    user_id: "user-1",
  },
];

describe("debt event confirmation", () => {
  it("is shown app-wide, so it survives the card leaving the list", async () => {
    record.mockResolvedValue({
      fieldErrors: {},
      message: "Debt event recorded.",
      ok: true,
    });
    const { unmount } = renderWithQueryClient(
      <DebtEventPanel accounts={accounts} debt={debt} />,
    );

    await userEvent.type(screen.getByLabelText("Amount"), "1000");
    await userEvent.click(screen.getByRole("button", { name: "Record event" }));
    await waitFor(() => expect(record).toHaveBeenCalled());
    unmount();

    await waitFor(() =>
      expect(getSyncState().notice).toBe("Debt event recorded."),
    );
  });
});
