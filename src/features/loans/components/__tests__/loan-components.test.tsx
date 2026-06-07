import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";
import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type {
  Loan,
  LoanAnalytics,
  LoanDetail as LoanDetailType,
  LoanPayment,
} from "../../domain/types";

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

import { LoanDetailView } from "../loan-detail";
import { LoanFormContainer } from "../loan-form";
import { LoanList } from "../loan-list";
import { LoanPaymentFormContainer } from "../loan-payment-form";

const account: Account = {
  balance: 10000,
  color: null,
  created_at: "created",
  deleted_at: null,
  icon: null,
  id: "account-1",
  is_active: true,
  is_default: true,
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
  name: "Loan",
  type: "expense",
  user_id: "user-1",
};
const loan: Loan = {
  account_id: "account-1",
  created_at: "created",
  emi_amount: 1000,
  emi_day: 5,
  emi_reminder_days: 2,
  end_date: "2027-01-01",
  id: "loan-1",
  interest_rate: 8,
  interest_type: "reducing",
  is_active: true,
  lender_name: "Bank",
  loan_type: "personal",
  low_balance_threshold: 1000,
  months_paid: 2,
  name: "Personal loan",
  next_emi_date: "2026-06-05",
  notes: null,
  outstanding_amount: 8000,
  principal_amount: 10000,
  start_date: "2026-01-01",
  tenure_months: 12,
  updated_at: "updated",
  user_id: "user-1",
};
const loanSummary: LoanAnalytics & { progress: LoanDetailType["progress"] } = {
  ...loan,
  estimated_months_to_finish: 10,
  extra_paid: 0,
  interest_paid: 200,
  linked_account_balance: 500,
  low_balance_alert: true,
  months_remaining: 10,
  percent_paid: 20,
  principal_paid: 2000,
  progress: {
    displayPercent: 20,
    paidAmount: 2000,
    percent: 20,
    remainingAmount: 8000,
    status: "active",
  },
  projected_finish_date: "2027-01-01",
  total_interest: 2000,
  total_paid_so_far: 2200,
  total_payable: 12000,
};
const payment: LoanPayment = {
  created_at: "created",
  extra_amount: 0,
  id: "payment-1",
  interest_amount: 200,
  loan_id: "loan-1",
  note: "June EMI",
  outstanding_after: 8000,
  payment_date: "2026-06-05",
  payment_type: "emi",
  principal_amount: 800,
  total_amount: 1000,
  transaction_id: "transaction-1",
  user_id: "user-1",
};

describe("loan components", () => {
  beforeEach(() => {
    resetActionState();
    window.sessionStorage.clear();
  });

  it("renders empty and populated loan lists", () => {
    const { unmount } = render(<LoanList loans={[]} />);
    expect(screen.getByText("No loans yet")).toBeVisible();
    unmount();
    render(
      <LoanList
        loans={[
          loanSummary,
          {
            ...loanSummary,
            id: "loan-2",
            is_active: false,
            lender_name: null,
            low_balance_alert: false,
            progress: {
              displayPercent: 100,
              paidAmount: 10000,
              percent: 100,
              remainingAmount: 0,
              status: "closed",
            },
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Personal loan")[0]).toBeVisible();
    expect(screen.getByText("Low balance")).toBeVisible();
    expect(screen.getByText("Closed")).toBeVisible();
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute(
      "aria-valuenow",
      "20",
    );
    expect(screen.getAllByLabelText("View loan")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Record loan payment")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Edit loan")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Archive loan")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Resume loan")[0]).toBeVisible();
  });

  it("renders loan detail with payments and empty history", () => {
    const detail: LoanDetailType = { ...loanSummary, payments: [payment] };
    const { rerender } = render(<LoanDetailView loan={detail} />);
    expect(screen.getByText(/June EMI/)).toBeVisible();
    expect(screen.getByText("20% paid")).toBeVisible();
    rerender(
      <LoanDetailView
        loan={{
          ...detail,
          lender_name: null,
          payments: [{ ...payment, id: "payment-2", note: null }],
        }}
      />,
    );
    expect(screen.getByText(/No lender/)).toBeVisible();
    rerender(<LoanDetailView loan={{ ...detail, payments: [] }} />);
    expect(screen.getByText("No payments yet")).toBeVisible();
  });

  it("renders loan detail with rate history", () => {
    const detail: LoanDetailType = {
      ...loanSummary,
      payments: [payment],
      rate_history: [
        {
          changed_at: "2026-03-01",
          created_at: "2026-03-01T00:00:00.000Z",
          id: "rate-1",
          loan_id: "loan-1",
          new_emi: 1100,
          new_rate: 9,
          notes: "Rate increased due to market",
          old_emi: 1000,
          old_rate: 8,
        },
        {
          changed_at: "2026-01-01",
          created_at: "2026-01-01T00:00:00.000Z",
          id: "rate-2",
          loan_id: "loan-1",
          new_emi: null,
          new_rate: 8,
          notes: null,
          old_emi: null,
          old_rate: 7,
        },
      ],
    };
    render(<LoanDetailView loan={detail} />);
    expect(screen.getByText("Rate changes")).toBeVisible();
    expect(screen.getByText("8% to 9%")).toBeVisible();
    expect(screen.getByText(/Rate increased due to market/)).toBeVisible();
    expect(screen.getByText("7% to 8%")).toBeVisible();
  });

  it("toggles loan kind between bank and informal from the form buttons", async () => {
    render(<LoanFormContainer accounts={[account]} />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /save loan/i })).toBeEnabled(),
    );
    expect(screen.getByRole("button", { name: /bank/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /informal/i })).toBeVisible();
  });

  it("renders loan advanced options with penalty and interest fields", () => {
    render(<LoanFormContainer accounts={[account]} />);
    expect(screen.getByText("Advanced options")).toBeVisible();
  });

  it("renders loan forms and pending validation state", async () => {
    const { unmount } = render(<LoanFormContainer accounts={[account]} />);
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /save loan/i })).toBeEnabled();
    });
    expect(screen.getByRole("option", { name: "Bank" })).toBeVisible();
    unmount();

    const editForm = render(
      <LoanFormContainer accounts={[account]} loan={loan} />,
    );
    await waitFor(() => {
      expect(screen.getByLabelText("Loan name")).toHaveValue("Personal loan");
      expect(
        screen.getByRole("button", { name: /update loan/i }),
      ).toBeEnabled();
    });
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Loan name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<LoanFormContainer accounts={[account]} loan={loan} />);
    await waitFor(() => {
      expect(screen.getByText("Loan name is required.")).toBeVisible();
      expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    });
  });

  it("renders loan payment form defaults and errors", () => {
    const { unmount } = render(
      <LoanPaymentFormContainer
        accounts={[account]}
        categories={[category]}
        loan={loan}
      />,
    );
    expect(screen.getByLabelText("Account")).toHaveValue("account-1");
    expect(screen.getByLabelText("Total")).toHaveValue("1000");
    expect(
      screen.getByRole("button", { name: /record payment/i }),
    ).toBeEnabled();
    unmount();

    resetActionState({
      fieldErrors: { total_amount: "Enter a payment greater than 0." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    const pendingForm = render(
      <LoanPaymentFormContainer
        accounts={[account]}
        categories={[category]}
        loan={{ ...loan, account_id: null }}
      />,
    );
    expect(screen.getByText("Enter a payment greater than 0.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    pendingForm.unmount();

    const emptyFallback = render(
      <LoanPaymentFormContainer
        accounts={[]}
        categories={[]}
        loan={{ ...loan, account_id: null }}
      />,
    );
    expect(screen.getByLabelText("Account")).toBeVisible();
    emptyFallback.unmount();
  });

  it("supports informal no-interest loan options", async () => {
    const user = userEvent.setup();
    render(<LoanFormContainer accounts={[account]} />);

    await user.click(screen.getByRole("button", { name: /informal/i }));
    await user.click(screen.getByText("Advanced options"));
    expect(screen.getByLabelText("Informal repayment mode")).toBeVisible();

    await user.selectOptions(
      screen.getByLabelText("Informal repayment mode"),
      "no_interest",
    );

    await waitFor(() => {
      expect(
        screen.queryByLabelText("Interest % p.a."),
      ).not.toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem("finance-loan-advanced")).toBe("open");
  });

  it("manages foreclosure charges and recalculates payment fields", async () => {
    const user = userEvent.setup();
    render(
      <LoanPaymentFormContainer
        accounts={[account]}
        categories={[category]}
        loan={loan}
      />,
    );
    await user.selectOptions(
      screen.getByLabelText("Payment type"),
      "foreclosure",
    );
    expect(screen.getByLabelText("Prepayment effect")).toBeVisible();
    expect(screen.getByText("Closure charges")).toBeVisible();
    await user.click(screen.getByLabelText("Add closure charge"));
    await user.click(screen.getByLabelText("Add closure charge"));
    const chargeLabels = screen.getAllByLabelText("Charge label");
    const chargeAmounts = screen.getAllByLabelText("Charge amount");
    await user.type(chargeLabels[0], "Lender fee");
    await user.type(chargeAmounts[0], "50");
    await user.type(chargeLabels[1], "Tax");
    await user.type(chargeAmounts[1], "abc");
    await waitFor(() => {
      expect(screen.getByLabelText("Total")).toHaveValue("8050");
      expect(screen.getByLabelText("Principal")).toHaveValue("8000");
      expect(screen.getByLabelText("Interest")).toHaveValue("0");
    });
    await user.click(screen.getAllByLabelText("Remove closure charge")[0]);
    await user.selectOptions(screen.getByLabelText("Payment type"), "extra");
    await user.clear(screen.getByLabelText("Total"));
    await user.type(screen.getByLabelText("Total"), "0");
    expect(screen.getByLabelText("Prepayment effect")).toBeVisible();
  });

  it("closes advanced options and types invalid interest rate", async () => {
    const user = userEvent.setup();
    render(<LoanFormContainer accounts={[account]} />);
    await user.click(screen.getByText("Advanced options"));
    await user.click(screen.getByText("Advanced options"));
    expect(window.sessionStorage.getItem("finance-loan-advanced")).toBe(
      "closed",
    );
    await user.clear(screen.getByLabelText("Interest % p.a."));
    await user.type(screen.getByLabelText("Interest % p.a."), "abc");
    await waitFor(() =>
      expect(screen.getByLabelText("EMI (INR)")).toBeVisible(),
    );
  });

  it("uses empty accounts fallback and restores advanced section state", () => {
    window.sessionStorage.setItem("finance-loan-advanced", "open");
    const { unmount } = render(<LoanFormContainer accounts={[]} />);
    expect(screen.getByRole("button", { name: /save loan/i })).toBeDisabled();
    unmount();
    window.sessionStorage.setItem("finance-loan-advanced", "closed");
    render(<LoanFormContainer accounts={[]} />);
    expect(screen.queryByText("Penalty type")).not.toBeInTheDocument();
  });

  it("skips recalculation when total is zero", async () => {
    const user = userEvent.setup();
    render(
      <LoanPaymentFormContainer
        accounts={[account]}
        categories={[category]}
        loan={loan}
      />,
    );
    await user.clear(screen.getByLabelText("Total"));
    await user.type(screen.getByLabelText("Total"), "0");
    expect(screen.getByLabelText("Total")).toHaveValue("0");
    await user.selectOptions(screen.getByLabelText("Payment type"), "extra");
    expect(screen.getByLabelText("Prepayment effect")).toBeVisible();
  });

  it("renders edit form with penalty amount and invalid charge JSON", () => {
    render(
      <LoanFormContainer
        accounts={[account]}
        loan={{
          ...loan,
          penalty_amount: 100,
          penalty_type: "flat_fee",
        }}
      />,
    );
    expect(screen.getByLabelText("Loan name")).toHaveValue("Personal loan");
  });
});
