import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";
import { renderWithQueryClient } from "@/test/render-with-query-client";

import type { Debt } from "../../domain/types";
import type { Account } from "@/features/accounts/domain/types";

const debtEventsMock = vi.hoisted(() => ({
  data: [] as Array<Record<string, unknown>>,
  isLoading: false,
}));

vi.mock("@/features/debts/hooks/use-debts", () => ({
  useDebtEvents: () => debtEventsMock,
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

import { DebtFormContainer } from "../debt-form";
import { DebtEventPanel } from "../debt-event-panel";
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

const accounts: Account[] = [
  {
    balance: 5000,
    color: null,
    created_at: "created",
    deleted_at: null,
    icon: null,
    id: "account-1",
    is_active: true,
    is_default: true,
    name: "Main account",
    type: "bank",
    updated_at: "updated",
    user_id: "user-1",
  },
];

describe("debt components", () => {
  beforeEach(() => {
    resetActionState();
    debtEventsMock.data = [];
    debtEventsMock.isLoading = false;
    window.sessionStorage.clear();
  });

  it("renders empty and populated debt lists", () => {
    const { unmount } = render(<DebtList accounts={accounts} debts={[]} />);
    expect(screen.getByText("No debts yet")).toBeVisible();
    unmount();

    renderWithQueryClient(
      <DebtList
        accounts={accounts}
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
    expect(screen.getAllByLabelText("Archive debt")[0]).toBeVisible();
    expect(
      screen.getAllByText("Events and repayment history")[0],
    ).toBeVisible();
  });

  it("renders debt form states", () => {
    const { unmount } = render(<DebtFormContainer accounts={accounts} />);
    expect(
      screen.getByRole("button", { name: /create debt account/i }),
    ).toBeEnabled();
    unmount();

    const editForm = render(
      <DebtFormContainer accounts={accounts} debt={debt} />,
    );
    expect(screen.getByLabelText("Person")).toHaveValue("Friend");
    expect(screen.getByRole("button", { name: /update debt/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { person_name: "Person name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<DebtFormContainer accounts={accounts} debt={debt} />);
    expect(screen.getByText("Person name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });

  it("reveals scheduled repayment and interest controls", async () => {
    const user = userEvent.setup();
    render(<DebtFormContainer accounts={accounts} />);

    await user.click(screen.getByText("Advanced options"));
    await user.click(screen.getByLabelText("Schedule repayments"));
    await user.selectOptions(screen.getByLabelText("Frequency"), "custom");

    expect(screen.getByLabelText("Repayment amount")).toBeVisible();
    expect(screen.getByLabelText("First repayment")).toBeVisible();
    expect(screen.getByLabelText("Every (days)")).toBeVisible();

    await user.click(screen.getByLabelText("Charge or track interest"));
    expect(screen.getByLabelText("Interest %")).toBeVisible();
    expect(screen.getByLabelText("Interest mode")).toBeVisible();
    expect(window.sessionStorage.getItem("finance-debt-advanced")).toBe("open");
  });

  it("disables debt creation when no account is available", () => {
    render(<DebtFormContainer accounts={[]} />);
    expect(
      screen.getByRole("button", { name: /create debt account/i }),
    ).toBeDisabled();
  });

  it("asks before taking a repayment larger than what is owed", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);

    await user.type(screen.getByLabelText("Amount"), "999999");

    expect(await screen.findByText(/more than what is owed/i)).toBeVisible();
  });

  it("handles settlement overpayments and non-cash events", async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);

    await user.selectOptions(screen.getByLabelText("Direction"), "settlement");
    await user.type(screen.getByLabelText("Amount"), "1001");
    expect(await screen.findByText(/more than what is owed/i)).toBeVisible();

    await user.click(
      screen.getByLabelText(/record it as an intentional overpayment/i),
    );
    await user.selectOptions(
      screen.getByLabelText("Direction"),
      "interest_accrual",
    );

    await waitFor(() => {
      expect(screen.queryByLabelText("Account")).not.toBeInTheDocument();
      expect(
        screen.queryByText(/more than what is owed/i),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText("Optional")).toBeVisible();
  });

  it("shows interest fields by default when editing a debt with interest enabled", () => {
    window.sessionStorage.setItem("finance-debt-advanced", "open");
    render(
      <DebtFormContainer
        accounts={accounts}
        debt={{
          ...debt,
          has_interest: true,
          interest_rate: 5,
          interest_mode: "simple",
        }}
      />,
    );
    expect(screen.getByLabelText("Interest %")).toBeVisible();
    expect(screen.getByLabelText("Interest mode")).toBeVisible();
    expect(screen.getByLabelText("Interest %")).toHaveValue("5");
  });

  it("defaults event_type to i_repaid when net_balance is negative", () => {
    renderWithQueryClient(
      <DebtEventPanel
        accounts={accounts}
        debt={{ ...debt, amount: -500, net_balance: -500 }}
      />,
    );
    expect(screen.getByLabelText("Direction")).toHaveValue("i_repaid");
  });

  it("shows no events recorded state when timeline is empty", () => {
    debtEventsMock.data = [];
    debtEventsMock.isLoading = false;
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(screen.getByText("No events recorded yet.")).toBeVisible();
  });

  it("renders event history with ledger references", () => {
    debtEventsMock.data = [
      {
        amount: 200,
        balance_effect: -200,
        created_at: "created",
        debt_id: "debt-1",
        event_date: "2026-06-06",
        event_type: "they_repaid",
        id: "event-1",
        notes: "UPI",
        reduces_side: "net",
        transaction_id: "transaction-1",
        user_id: "user-1",
      },
    ];

    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(screen.getByText("UPI", { exact: false })).toBeVisible();
    expect(screen.getByText("Ledger")).toBeVisible();
  });

  it("handles empty accounts in event panel form", () => {
    renderWithQueryClient(<DebtEventPanel accounts={[]} debt={debt} />);
    expect(screen.getByLabelText("Direction")).toBeVisible();
    expect(screen.getByLabelText("Amount")).toBeVisible();
  });

  it("shows loading state in event timeline", () => {
    debtEventsMock.isLoading = true;
    debtEventsMock.data = [];
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(
      screen.queryByText("No events recorded yet."),
    ).not.toBeInTheDocument();
  });

  it("handles null events data gracefully", () => {
    debtEventsMock.data = null as unknown as Array<Record<string, unknown>>;
    debtEventsMock.isLoading = false;
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(screen.getByText("No events recorded yet.")).toBeVisible();
  });

  it("renders event without notes or ledger reference", () => {
    debtEventsMock.data = [
      {
        amount: 100,
        balance_effect: -100,
        created_at: "created",
        debt_id: "debt-1",
        event_date: "2026-06-06",
        event_type: "they_repaid",
        id: "event-2",
        notes: null,
        reduces_side: "net",
        transaction_id: null,
        user_id: "user-1",
      },
    ];

    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(screen.getAllByText("They repaid")).toHaveLength(2);
    expect(screen.queryByText("Ledger")).not.toBeInTheDocument();
  });

  it("disables record event button when form is pending", () => {
    actionStateMock.pending = true;
    renderWithQueryClient(<DebtEventPanel accounts={accounts} debt={debt} />);
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });

  it("shows negative balance prefix for debts with negative net_balance", () => {
    renderWithQueryClient(
      <DebtList
        accounts={accounts}
        debts={[{ ...debt, id: "debt-neg", net_balance: -500, amount: 500 }]}
      />,
    );
    expect(screen.getByText(/-₹500/)).toBeVisible();
  });

  it("renders debt form with repayment and custom interval defaults", () => {
    window.sessionStorage.setItem("finance-debt-advanced", "open");
    render(
      <DebtFormContainer
        accounts={accounts}
        debt={{
          ...debt,
          repayment_enabled: true,
          repayment_amount: 200,
          repayment_frequency: "custom",
          repayment_interval_days: 15,
          repayment_start_date: "2026-07-01",
        }}
      />,
    );
    expect(screen.getByLabelText("Repayment amount")).toHaveValue("200");
    expect(screen.getByLabelText("First repayment")).toHaveValue("01-07-2026");
    expect(screen.getByLabelText("Every (days)")).toHaveValue("15");
  });

  it("persists closed state when advanced section is closed", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem("finance-debt-advanced", "open");
    render(<DebtFormContainer accounts={accounts} />);

    expect(screen.getByLabelText("Schedule repayments")).toBeVisible();
    await user.click(screen.getByText("Advanced options"));
    expect(window.sessionStorage.getItem("finance-debt-advanced")).toBe(
      "closed",
    );
  });

  it("shows an archived debt as history, with nothing to change", () => {
    renderWithQueryClient(
      <DebtList
        accounts={accounts}
        debts={[{ ...debt, status: "archived" }]}
      />,
    );

    expect(screen.getByText("Archived")).toBeInTheDocument();
    expect(screen.queryByLabelText("Archive debt")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Edit debt")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Record event" }),
    ).not.toBeInTheDocument();
  });
});
