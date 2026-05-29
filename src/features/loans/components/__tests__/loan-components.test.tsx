import { render, screen } from "@testing-library/react";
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
    const detail: LoanDetailType = {
      ...loanSummary,
      payments: [payment],
    };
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

  it("renders loan forms and pending validation state", () => {
    const { unmount } = render(<LoanFormContainer accounts={[account]} />);
    expect(screen.getByRole("button", { name: /save loan/i })).toBeEnabled();
    expect(screen.getByRole("option", { name: "Bank" })).toBeVisible();
    unmount();

    const editForm = render(
      <LoanFormContainer accounts={[account]} loan={loan} />,
    );
    expect(screen.getByLabelText("Name")).toHaveValue("Personal loan");
    expect(screen.getByRole("button", { name: /update loan/i })).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Loan name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<LoanFormContainer accounts={[account]} loan={loan} />);
    expect(screen.getByText("Loan name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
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
    expect(screen.getByRole("button", { name: /record payment/i })).toBeEnabled();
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
      <LoanPaymentFormContainer accounts={[]} categories={[]} loan={{ ...loan, account_id: null }} />,
    );
    expect(screen.getByLabelText("Account")).toBeVisible();
    emptyFallback.unmount();
  });
});
