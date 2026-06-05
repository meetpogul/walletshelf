import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Subscription } from "../../domain/types";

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

import { SubscriptionFormContainer } from "../subscription-form";
import { SubscriptionList } from "../subscription-list";

const account: Account = {
  balance: 1000,
  color: null,
  created_at: "created",
  deleted_at: null,
  icon: null,
  id: "account-1",
  is_active: true,
  is_default: false,
  name: "Bank",
  type: "bank",
  updated_at: "updated",
  user_id: "user-1",
};

const category: Category = {
  color: null,
  created_at: "created",
  deleted_at: null,
  icon: null,
  id: "category-1",
  is_default: false,
  name: "Apps",
  type: "expense",
  user_id: "user-1",
};

const subscription: Subscription = {
  account_id: "account-1",
  accounts: { id: "account-1", name: "Bank", type: "bank" },
  amount: 799,
  billing_cycle: "monthly",
  category_id: "category-1",
  categories: {
    color: null,
    icon: null,
    id: "category-1",
    name: "Apps",
    type: "expense",
  },
  created_at: "created",
  id: "subscription-1",
  is_active: true,
  last_used_date: "2026-05-01",
  name: "Streaming",
  next_renewal_date: "2026-06-01",
  notes: "Family",
  reminder_days: 3,
  updated_at: "updated",
  url: "https://example.com",
  user_id: "user-1",
};

describe("subscription components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders empty and populated subscription lists", () => {
    const { unmount } = render(<SubscriptionList subscriptions={[]} />);
    expect(screen.getByText("No subscriptions yet")).toBeVisible();
    unmount();

    render(
      <SubscriptionList
        subscriptions={[
          subscription,
          {
            ...subscription,
            account_id: null,
            accounts: null,
            id: "subscription-2",
            is_active: false,
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Streaming")[0]).toBeVisible();
    expect(screen.getByText("Paused")).toBeVisible();
    expect(screen.getAllByLabelText("Mark subscription renewed")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Edit subscription")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Pause subscription")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Resume subscription")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Delete subscription")[0]).toBeVisible();
  });

  it("renders subscription form states", () => {
    const { unmount } = render(
      <SubscriptionFormContainer accounts={[account]} categories={[category]} />,
    );
    expect(screen.getByRole("button", { name: /save subscription/i })).toBeEnabled();
    expect(screen.getByRole("option", { name: "Bank" })).toBeVisible();
    unmount();

    const editForm = render(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
        subscription={subscription}
      />,
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Streaming");
    expect(screen.getByRole("button", { name: /update subscription/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Subscription name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
        subscription={subscription}
      />,
    );
    expect(screen.getByText("Subscription name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
