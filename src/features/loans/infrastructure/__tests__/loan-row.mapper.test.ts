import { describe, expect, it } from "vitest";

import {
  loanAnalyticsFromRow,
  loanFromRow,
  loanPaymentFromRow,
} from "../loan-row.mapper";

describe("loan row mapper", () => {
  it("normalizes loan, analytics, and payment rows", () => {
    expect(
      loanFromRow({
        account_id: "",
        created_at: "created",
        emi_amount: "5000",
        emi_day: 5,
        emi_reminder_days: 2,
        end_date: "2027-01-01",
        id: "loan-1",
        interest_rate: "8.5",
        interest_type: "bad",
        is_active: true,
        lender_name: "",
        loan_type: "bad",
        low_balance_threshold: null,
        months_paid: 1,
        name: "Loan",
        next_emi_date: "2026-06-05",
        notes: "",
        outstanding_amount: "9000",
        principal_amount: "10000",
        start_date: "2026-01-01",
        tenure_months: 12,
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      account_id: null,
      interest_type: "reducing",
      lender_name: null,
      loan_type: "other",
      low_balance_threshold: null,
      notes: null,
      outstanding_amount: 9000,
    });
    expect(
      loanAnalyticsFromRow({
        account_id: "account-1",
        created_at: "created",
        emi_amount: 5000,
        emi_day: 5,
        emi_reminder_days: 2,
        end_date: "2027-01-01",
        estimated_months_to_finish: null,
        extra_paid: "100",
        id: "loan-1",
        interest_paid: "200",
        interest_rate: 8,
        interest_type: "flat",
        is_active: false,
        lender_name: "Bank",
        linked_account_balance: "1000",
        loan_type: "home",
        low_balance_alert: true,
        low_balance_threshold: "2000",
        months_paid: 2,
        months_remaining: 10,
        name: "Loan",
        next_emi_date: "2026-06-05",
        outstanding_amount: 0,
        percent_paid: "100",
        principal_amount: 10000,
        principal_paid: "9700",
        projected_finish_date: "",
        start_date: "2026-01-01",
        tenure_months: 12,
        total_interest: "2000",
        total_paid_so_far: "10000",
        total_payable: "12000",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      interest_type: "flat",
      linked_account_balance: 1000,
      loan_type: "home",
      low_balance_alert: true,
      projected_finish_date: null,
    });
    expect(
      loanAnalyticsFromRow({
        account_id: "account-1",
        created_at: "created",
        emi_amount: 1,
        end_date: "2027-01-01",
        estimated_months_to_finish: 3,
        id: "loan-3",
        interest_rate: 1,
        interest_type: "reducing",
        is_active: true,
        loan_type: "personal",
        name: "Loan",
        next_emi_date: "2026-06-05",
        notes: "Keep",
        outstanding_amount: 1,
        principal_amount: 2,
        projected_finish_date: "2026-09-01",
        start_date: "2026-01-01",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      estimated_months_to_finish: 3,
      linked_account_balance: null,
      notes: "Keep",
      projected_finish_date: "2026-09-01",
    });
    expect(
      loanAnalyticsFromRow({
        account_id: "account-1",
        created_at: "created",
        emi_amount: 1,
        end_date: "2027-01-01",
        id: "loan-view",
        interest_rate: 1,
        interest_type: "reducing",
        loan_type: "personal",
        name: "Loan",
        next_emi_date: "2026-06-05",
        outstanding_amount: 1,
        principal_amount: 2,
        start_date: "2026-01-01",
        updated_at: "updated",
        user_id: "user-1",
      }).is_active,
    ).toBe(true);
    expect(
      loanPaymentFromRow({
        created_at: "created",
        extra_amount: "0",
        id: "payment-1",
        interest_amount: "200",
        loan_id: "loan-1",
        note: "",
        outstanding_after: "9000",
        payment_date: "2026-06-05",
        payment_type: "bad",
        principal_amount: "800",
        total_amount: "1000",
        transaction_id: "",
        user_id: "user-1",
      }),
    ).toMatchObject({
      note: null,
      payment_type: "emi",
      transaction_id: null,
    });
    expect(
      loanPaymentFromRow({
        created_at: "created",
        id: "payment-2",
        loan_id: "loan-1",
        note: "Paid",
        outstanding_after: 0,
        payment_date: "2026-06-05",
        payment_type: "emi",
        total_amount: 1,
        transaction_id: "transaction-1",
        user_id: "user-1",
      }),
    ).toMatchObject({ note: "Paid", transaction_id: "transaction-1" });
    ["car", "personal", "education", "business", "gold", "other"].forEach(
      (loan_type) => {
        expect(
          loanFromRow({
            account_id: "account-1",
            created_at: "created",
            emi_amount: 1,
            end_date: "2026-01-01",
            id: `loan-${loan_type}`,
            interest_rate: 1,
            interest_type: "reducing",
            is_active: true,
            loan_type,
            name: "Loan",
            next_emi_date: "2026-01-01",
            outstanding_amount: 1,
            principal_amount: 1,
            start_date: "2026-01-01",
            updated_at: "updated",
            user_id: "user-1",
          }).loan_type,
        ).toBe(loan_type);
      },
    );
    ["interest_only", "extra", "partial", "foreclosure"].forEach(
      (payment_type) => {
        expect(
          loanPaymentFromRow({
            created_at: "created",
            id: `payment-${payment_type}`,
            loan_id: "loan-1",
            outstanding_after: 0,
            payment_date: "2026-06-05",
            payment_type,
            total_amount: 1,
            transaction_id: "transaction-1",
            user_id: "user-1",
          }).payment_type,
        ).toBe(payment_type);
      },
    );
  });
});
