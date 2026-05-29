import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type { Debt } from "../../domain/types";

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    useActionState: vi.fn(() => [
      actionStateMock.state,
      actionStateMock.formAction,
      actionStateMock.pending,
    ]),
  };
});

import { DebtFormContainer } from "../debt-form";
import { DebtList } from "../debt-list";

const debt: Debt = {
  amount: 1000,
  created_at: "created",
  due_date: "2026-06-01",
  id: "debt-1",
  is_settled: false,
  note: "Dinner",
  person_name: "Friend",
  settled_at: null,
  type: "i_owe",
  updated_at: "updated",
  user_id: "user-1",
};

describe("debt components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders empty and populated debt lists", () => {
    const { unmount } = render(<DebtList debts={[]} />);
    expect(screen.getByText("No debts yet")).toBeVisible();
    unmount();

    render(
      <DebtList
        debts={[
          debt,
          {
            ...debt,
            due_date: null,
            id: "debt-2",
            is_settled: true,
            note: null,
            type: "they_owe",
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Friend")[0]).toBeVisible();
    expect(screen.getByText("I owe")).toBeVisible();
    expect(screen.getByText("They owe")).toBeVisible();
    expect(screen.getByText("Settled")).toBeVisible();
    expect(screen.getByText("No due date")).toBeVisible();
    expect(screen.getAllByLabelText("Edit debt")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Settle debt")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Reopen debt")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Delete debt")[0]).toBeVisible();
  });

  it("renders debt form states", () => {
    const { unmount } = render(<DebtFormContainer />);
    expect(screen.getByRole("button", { name: /save debt/i })).toBeEnabled();
    unmount();

    const editForm = render(<DebtFormContainer debt={debt} />);
    expect(screen.getByLabelText("Who")).toHaveValue("Friend");
    expect(screen.getByRole("button", { name: /update debt/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { person_name: "Person name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<DebtFormContainer debt={debt} />);
    expect(screen.getByText("Person name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
