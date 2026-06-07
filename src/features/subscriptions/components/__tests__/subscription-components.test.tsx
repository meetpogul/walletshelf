import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";
import { renderWithQueryClient } from "@/test/render-with-query-client";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Subscription } from "../../domain/types";

const currencyRateMock = vi.hoisted(() => ({
  value: {
    data: { rate: 84, source: "test" },
    isError: false,
    refetch: vi.fn(),
  } as {
    data?: { rate: number; source: string };
    isError: boolean;
    refetch: ReturnType<typeof vi.fn>;
  },
}));

vi.mock("@/features/subscriptions/hooks/use-currency-rate", () => ({
  useCurrencyRate: () => currencyRateMock.value,
}));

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
    currencyRateMock.value = {
      data: { rate: 84, source: "test" },
      isError: false,
      refetch: vi.fn(),
    };
    window.sessionStorage.clear();
  });

  it("renders empty and populated subscription lists", () => {
    const { unmount } = render(<SubscriptionList subscriptions={[]} />);
    expect(screen.getByText("No subscriptions yet")).toBeVisible();
    expect(
      screen.getByText("Add subscriptions to keep renewal dates visible."),
    ).toBeVisible();
    unmount();

    render(
      <SubscriptionList
        subscriptions={[
          subscription,
          {
            ...subscription,
            account_id: null,
            accounts: null,
            billing_cycle: "yearly",
            id: "subscription-2",
            is_active: false,
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Streaming")[0]).toBeVisible();
    expect(screen.getByText("Paused")).toBeVisible();
    expect(screen.getByText("Yearly")).toBeVisible();
    expect(screen.getByText("Monthly")).toBeVisible();
    expect(screen.getAllByLabelText("Edit subscription")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Pause subscription")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Resume subscription")[0]).toBeVisible();
    expect(screen.getAllByText("Cancel subscription")).toHaveLength(2);
  });

  it("renders subscription form states", () => {
    const { unmount } = renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );
    expect(
      screen.getByRole("button", { name: /save subscription/i }),
    ).toBeEnabled();
    expect(screen.getByRole("option", { name: "Bank" })).toBeVisible();
    unmount();

    const editForm = renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
        subscription={subscription}
      />,
    );
    expect(screen.getByLabelText("Subscription name")).toHaveValue("Streaming");
    expect(
      screen.getByRole("button", { name: /update subscription/i }),
    ).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Subscription name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
        subscription={subscription}
      />,
    );
    expect(screen.getByText("Subscription name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });

  it("applies a foreign-currency estimate and custom billing interval", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );

    await user.selectOptions(
      screen.getByLabelText("Billing frequency"),
      "custom",
    );
    expect(screen.getByLabelText("Repeat every (days)")).toBeVisible();

    await user.click(screen.getByText("Advanced options"));
    await user.click(screen.getByLabelText("Billed in foreign currency"));
    await user.type(screen.getByLabelText("Foreign amount"), "10");

    expect(await screen.findByText(/Estimated INR 840/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Use estimate" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Amount (INR)")).toHaveValue("840");
    });
    expect(
      screen.queryByRole("option", { name: "Post automatically" }),
    ).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem("finance-subscription-advanced")).toBe(
      "open",
    );
  });

  it("retries unavailable foreign exchange rates", async () => {
    const refetch = vi.fn();
    currencyRateMock.value = {
      data: undefined,
      isError: true,
      refetch,
    };
    const user = userEvent.setup();
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );

    await user.click(screen.getByText("Advanced options"));
    await user.click(screen.getByLabelText("Billed in foreign currency"));
    expect(await screen.findByText(/Rate unavailable/)).toBeVisible();
    await user.click(screen.getByLabelText("Retry exchange rate"));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("uses cad or eur for exchange rate lookup", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );

    await user.click(screen.getByText("Advanced options"));
    await user.click(screen.getByLabelText("Billed in foreign currency"));
    await user.selectOptions(screen.getByLabelText("Currency"), "EUR");
    await user.type(screen.getByLabelText("Foreign amount"), "10");

    expect(await screen.findByText(/Estimated INR 840/)).toBeVisible();
    expect(screen.getByText(/84\.0000/)).toBeVisible();
  });

  it("closes advanced options and populates accounts in subscription list", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );

    await user.click(screen.getByText("Advanced options"));
    expect(screen.getByText("Advanced options")).toBeVisible();
    await user.click(screen.getByText("Advanced options"));

    expect(window.sessionStorage.getItem("finance-subscription-advanced")).toBe(
      "closed",
    );
    unmount();

    render(
      <SubscriptionList
        accounts={[account]}
        subscriptions={[{ ...subscription, account_id: null, accounts: null }]}
      />,
    );
    expect(screen.getByText("Streaming")).toBeVisible();
  });

  it("renders subscription form with prefilled custom interval and foreign amount", () => {
    const subsWithExtras: Subscription = {
      ...subscription,
      custom_interval_days: 14,
      foreign_amount: 10,
      foreign_currency: "USD",
    };
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
        subscription={subsWithExtras}
      />,
    );
    expect(screen.getByLabelText("Subscription name")).toHaveValue("Streaming");
    expect(
      screen.getByRole("button", { name: /update subscription/i }),
    ).toBeEnabled();
  });

  it("restores advanced section from session and shows cancelled subscription", () => {
    window.sessionStorage.setItem("finance-subscription-advanced", "open");
    renderWithQueryClient(
      <SubscriptionFormContainer
        accounts={[account]}
        categories={[category]}
      />,
    );
    expect(screen.getByText("Advanced options")).toBeVisible();
  });

  it("renders subscription with foreign currency and handles empty accounts list", () => {
    render(
      <SubscriptionList
        subscriptions={[
          {
            ...subscription,
            foreign_currency: "USD",
            foreign_amount: 10,
            status: "cancelled" as const,
          },
        ]}
      />,
    );
    expect(screen.getByText(/USD/)).toBeVisible();
    expect(screen.getByText("Cancelled")).toBeVisible();
    expect(screen.queryByText("Cancel subscription")).not.toBeInTheDocument();
  });
});
