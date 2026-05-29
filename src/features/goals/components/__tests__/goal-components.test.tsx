import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type { Goal, GoalDetail as GoalDetailType } from "../../domain/types";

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

import { GoalDetail } from "../goal-detail";
import { GoalFormContainer } from "../goal-form";
import { GoalList } from "../goal-list";

const goal: Goal = {
  color: null,
  created_at: "2026-05-01T00:00:00.000Z",
  current_amount: 5000,
  deadline: "2026-12-31",
  icon: null,
  id: "goal-1",
  is_achieved: false,
  name: "Emergency fund",
  target_amount: 10000,
  updated_at: "2026-05-01T00:00:00.000Z",
  user_id: "user-1",
};

describe("goal components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders empty and populated goal lists", () => {
    const { unmount } = render(<GoalList goals={[]} />);
    expect(screen.getByText("No goals yet")).toBeVisible();
    unmount();

    render(
      <GoalList
        goals={[
          goal,
          { ...goal, deadline: null, id: "goal-2", is_achieved: true },
        ]}
      />,
    );
    expect(screen.getAllByText("Emergency fund")[0]).toBeVisible();
    expect(screen.getByText("In progress")).toBeVisible();
    expect(screen.getByText("Achieved")).toBeVisible();
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
    expect(screen.getAllByLabelText("View goal")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Edit goal")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Mark goal achieved")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Mark goal active")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Delete goal")[0]).toBeVisible();
  });

  it("renders goal detail with transactions and wishlist items", () => {
    const detail: GoalDetailType = {
      ...goal,
      progress: {
        displayPercent: 100,
        percent: 120,
        remaining: 0,
        status: "achieved",
      },
      transactions: [
        {
          account_id: "account-1",
          amount: 5000,
          category_id: null,
          created_at: "created",
          date: "2026-05-01",
          deleted_at: null,
          id: "tx-1",
          merchant_name: null,
          note: "Bonus",
          payment_method: null,
          project_id: null,
          savings_goal_id: "goal-1",
          time: null,
          type: "income",
          updated_at: "updated",
          user_id: "user-1",
        },
        {
          account_id: "account-1",
          amount: 1000,
          category_id: null,
          created_at: "created",
          date: "2026-05-02",
          deleted_at: null,
          id: "tx-2",
          merchant_name: null,
          note: null,
          payment_method: null,
          project_id: null,
          savings_goal_id: "goal-1",
          time: null,
          type: "income",
          updated_at: "updated",
          user_id: "user-1",
        },
      ],
      wishlistItems: [
        {
          amount: 10000,
          created_at: "created",
          id: "item-1",
          is_purchased: false,
          name: "Course",
          notes: null,
          priority: "high",
          purchased_at: null,
          savings_goal_id: "goal-1",
          target_date: null,
          updated_at: "updated",
          url: null,
          user_id: "user-1",
        },
      ],
    };

    render(<GoalDetail goal={detail} />);
    expect(screen.getByText("120% saved")).toBeVisible();
    expect(screen.getByText("Bonus")).toBeVisible();
    expect(screen.getByText("Goal contribution")).toBeVisible();
    expect(screen.getByText("Course")).toBeVisible();
  });

  it("renders goal detail empty states and form states", () => {
    render(
      <GoalDetail
        goal={{
          ...goal,
          deadline: null,
          progress: {
            displayPercent: 50,
            percent: 50,
            remaining: 5000,
            status: "active",
          },
          transactions: [],
          wishlistItems: [],
        }}
      />,
    );
    expect(screen.getByText("No contributions yet")).toBeVisible();
    expect(screen.getByText("No linked items")).toBeVisible();

    const { unmount } = render(<GoalFormContainer />);
    expect(screen.getByRole("button", { name: /save goal/i })).toBeEnabled();
    unmount();

    const editForm = render(<GoalFormContainer goal={goal} />);
    expect(screen.getByRole("button", { name: /update goal/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Goal name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<GoalFormContainer goal={goal} />);
    expect(screen.getByLabelText("Name")).toHaveValue("Emergency fund");
    expect(screen.getByText("Goal name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
