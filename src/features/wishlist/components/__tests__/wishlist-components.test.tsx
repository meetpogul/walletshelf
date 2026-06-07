import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type { Goal } from "@/features/goals/domain/types";
import type { WishlistItem } from "../../domain/types";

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

import { WishlistFormContainer } from "../wishlist-form";
import { WishlistList } from "../wishlist-list";

const goal: Goal = {
  color: null,
  created_at: "created",
  current_amount: 100,
  deadline: null,
  icon: null,
  id: "goal-1",
  is_achieved: false,
  name: "Goal",
  target_amount: 1000,
  updated_at: "updated",
  user_id: "user-1",
};

const item: WishlistItem = {
  amount: 75000,
  created_at: "created",
  id: "item-1",
  is_purchased: false,
  name: "Laptop",
  notes: "Work",
  priority: "high",
  purchased_at: null,
  savings_goal_id: "goal-1",
  savings_goals: {
    current_amount: 100,
    id: "goal-1",
    is_achieved: false,
    name: "Goal",
    target_amount: 1000,
  },
  target_date: "2026-07-01",
  updated_at: "updated",
  url: "https://example.com",
  user_id: "user-1",
};

describe("wishlist components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders empty and populated wishlist lists", () => {
    const { unmount } = render(<WishlistList items={[]} />);
    expect(screen.getByText("No wishlist items yet")).toBeVisible();
    unmount();

    render(
      <WishlistList
        items={[
          item,
          {
            ...item,
            id: "item-2",
            is_purchased: true,
            savings_goal_id: null,
            savings_goals: null,
            target_date: null,
            url: null,
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Laptop")[0]).toBeVisible();
    expect(screen.getAllByText("High")[0]).toBeVisible();
    expect(screen.getByText("Purchased")).toBeVisible();
    expect(screen.getByText(/No linked goal/)).toBeVisible();
    expect(screen.getAllByLabelText("Edit wishlist item")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Mark item purchased")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Mark item unpurchased")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Delete wishlist item")[0]).toBeVisible();
  });

  it("renders wishlist form create and edit states", () => {
    const { unmount } = render(<WishlistFormContainer goals={[goal]} />);
    expect(screen.getByLabelText("Linked goal")).toHaveValue("");
    expect(screen.getByRole("option", { name: "Goal" })).toBeVisible();
    expect(screen.getByRole("button", { name: /save item/i })).toBeEnabled();
    unmount();

    const editForm = render(
      <WishlistFormContainer goals={[goal]} item={item} />,
    );
    expect(screen.getByRole("button", { name: /update item/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { amount: "Enter an amount greater than 0." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<WishlistFormContainer goals={[goal]} item={item} />);
    expect(screen.getByLabelText("Item")).toHaveValue("Laptop");
    expect(screen.getByText("Enter an amount greater than 0.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
