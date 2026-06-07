import { describe, expect, it } from "vitest";

import { LoanId } from "../value-objects/loan-id";
import {
  calculateLoanProgress,
  calculateOutstandingAfterPayment,
  clampLoanProgress,
  getLoanStatus,
  paymentReducesPrincipal,
} from "../progress";
import { loanFormSchema, loanPaymentFormSchema } from "../loan.schema";
import { validateLoanForm, validateLoanPaymentForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("loan domain", () => {
  it("calculates progress, status, and payment effects", () => {
    expect(
      calculateLoanProgress({
        is_active: true,
        outstanding_amount: 400,
        principal_amount: 1000,
      }),
    ).toEqual({
      displayPercent: 60,
      paidAmount: 600,
      percent: 60,
      remainingAmount: 400,
      status: "active",
    });
    expect(
      calculateLoanProgress({
        is_active: true,
        outstanding_amount: -10,
        principal_amount: 100,
      }).displayPercent,
    ).toBe(100);
    expect(
      calculateLoanProgress({
        is_active: false,
        outstanding_amount: 0,
        principal_amount: 0,
      }),
    ).toMatchObject({ displayPercent: 0, percent: 0, status: "closed" });
    expect(getLoanStatus({ is_active: true, outstanding_amount: 0 })).toBe(
      "closed",
    );
    expect(clampLoanProgress(-1)).toBe(0);
    expect(clampLoanProgress(41)).toBe(41);
    expect(clampLoanProgress(120)).toBe(100);
    expect(
      calculateOutstandingAfterPayment(1000, {
        extraAmount: 50,
        paymentType: "emi",
        principalAmount: 200,
      }),
    ).toBe(750);
    expect(
      calculateOutstandingAfterPayment(1000, {
        extraAmount: 0,
        paymentType: "interest_only",
        principalAmount: 0,
      }),
    ).toBe(1000);
    expect(
      calculateOutstandingAfterPayment(1000, {
        extraAmount: 0,
        paymentType: "foreclosure",
        principalAmount: 1000,
      }),
    ).toBe(0);
    expect(paymentReducesPrincipal("interest_only")).toBe(false);
    expect(paymentReducesPrincipal("extra")).toBe(true);
  });

  it("validates loan form input and normalized values", () => {
    const result = validateLoanForm(
      form({
        account_id: "account-1",
        emi_amount: "5,000",
        emi_day: "5",
        emi_reminder_days: "2",
        end_date: "2027-01-01",
        interest_rate: "8.5",
        interest_type: "reducing",
        informal_mode: "",
        is_active: "on",
        ledger_action: "manual_approval",
        lender_name: " Bank ",
        loan_kind: "bank",
        loan_type: "home",
        low_balance_threshold: "1000",
        name: " Home loan ",
        next_emi_date: "2026-06-05",
        notes: " Primary ",
        outstanding_amount: "",
        principal_amount: "100000",
        start_date: "2026-01-01",
        tenure_months: "24",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        lenderName: "Bank",
        loanType: "home",
        name: "Home loan",
        outstandingAmount: null,
      });
    }
    expect(
      loanFormSchema.safeParse({
        account_id: "account-1",
        emi_amount: 1,
        emi_day: 1,
        emi_reminder_days: 0,
        end_date: "2026-02-01",
        interest_rate: 1,
        interest_type: "flat",
        informal_mode: "",
        is_active: false,
        ledger_action: "manual_approval",
        lender_name: null,
        loan_kind: "bank",
        loan_type: "other",
        low_balance_threshold: null,
        name: "Loan",
        next_emi_date: "2026-01-02",
        notes: null,
        outstanding_amount: 0,
        penalty_amount: null,
        penalty_type: "",
        principal_amount: 1,
        start_date: "2026-01-01",
        tenure_months: 1,
      }).success,
    ).toBe(true);
    expect(
      loanFormSchema.safeParse({
        account_id: "",
        emi_amount: "1",
        emi_day: "1",
        emi_reminder_days: "2",
        end_date: "2025-01-01",
        interest_rate: "1",
        interest_type: "reducing",
        informal_mode: "",
        is_active: "false",
        ledger_action: "manual_approval",
        lender_name: "",
        loan_kind: "bank",
        loan_type: "car",
        low_balance_threshold: "",
        name: "Loan",
        next_emi_date: "2026-01-01",
        notes: "",
        outstanding_amount: "",
        penalty_amount: "",
        penalty_type: "",
        principal_amount: "0",
        start_date: "2026-01-01",
        tenure_months: "1",
      }).success,
    ).toBe(false);
    const defaulted = validateLoanForm(
      form({
        account_id: "account-1",
        emi_amount: "100",
        end_date: "2026-02-01",
        interest_rate: "1",
        interest_type: "flat",
        ledger_action: "manual_approval",
        loan_kind: "bank",
        loan_type: "gold",
        name: "Loan",
        next_emi_date: "2026-01-02",
        principal_amount: "1000",
        start_date: "2026-01-01",
        tenure_months: "12",
      }),
    );
    expect(defaulted.ok).toBe(true);
    expect(LoanId.from(" loan-1 ").value).toBe("loan-1");
  });

  it("returns field errors for invalid loan values", () => {
    const result = validateLoanForm(
      form({
        emi_amount: "0",
        emi_day: "40",
        emi_reminder_days: "-1",
        end_date: "2025-01-01",
        interest_rate: "0",
        interest_type: "bad",
        loan_type: "bad",
        low_balance_threshold: "0",
        next_emi_date: "bad",
        outstanding_amount: "-1",
        principal_amount: "0",
        start_date: "2026-01-01",
        tenure_months: "0",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.name).toBeDefined();
      expect(result.state.fieldErrors?.loan_type).toBeDefined();
      expect(result.state.fieldErrors?.low_balance_threshold).toBeDefined();
    }
    expect(() => LoanId.from(" ")).toThrow("loan id is required.");
  });

  it("validates loan payment form values and payment rules", () => {
    const result = validateLoanPaymentForm(
      form({
        account_id: "account-1",
        category_id: "category-1",
        extra_amount: "100",
        interest_amount: "200",
        note: " EMI ",
        payment_date: "2026-06-05",
        payment_type: "emi",
        principal_amount: "700",
        total_amount: "1000",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        extraAmount: 100,
        interestAmount: 200,
        principalAmount: 700,
        totalAmount: 1000,
      });
    }
    expect(
      loanPaymentFormSchema.safeParse({
        account_id: "account-1",
        category_id: null,
        charges_json: "[]",
        extra_amount: 0,
        interest_amount: 10,
        note: null,
        payment_date: "2026-06-05",
        payment_type: "interest_only",
        prepayment_mode: "",
        principal_amount: 0,
        total_amount: 10,
      }).success,
    ).toBe(true);
    const defaulted = validateLoanPaymentForm(
      form({
        account_id: "account-1",
        interest_amount: "10",
        payment_date: "2026-06-05",
        payment_type: "interest_only",
        total_amount: "10",
      }),
    );
    expect(defaulted.ok).toBe(true);
    const defaultInterest = validateLoanPaymentForm(
      form({
        account_id: "account-1",
        payment_date: "2026-06-05",
        payment_type: "emi",
        principal_amount: "10",
        total_amount: "10",
      }),
    );
    expect(defaultInterest.ok).toBe(true);
  });

  it("returns field errors for invalid payment breakdowns", () => {
    const result = validateLoanPaymentForm(
      form({
        account_id: "",
        extra_amount: "1",
        interest_amount: "1",
        payment_date: "bad",
        payment_type: "interest_only",
        principal_amount: "1",
        total_amount: "4",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.account_id).toBeDefined();
      expect(result.state.fieldErrors?.payment_date).toBeDefined();
      expect(result.state.fieldErrors?.payment_type).toBeDefined();
      expect(result.state.fieldErrors?.total_amount).toBeDefined();
    }
  });

  it("rejects invalid payment charges json", () => {
    const result = validateLoanPaymentForm(
      form({
        account_id: "account-1",
        payment_date: "2026-06-05",
        payment_type: "emi",
        total_amount: "100",
        charges_json: "not-json",
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.charges_json).toBeDefined();
    }
  });

  it("rejects informal no-interest loans with non-zero rate", () => {
    const result = validateLoanForm(
      form({
        account_id: "account-1",
        emi_amount: "1000",
        end_date: "2027-01-01",
        interest_rate: "5",
        interest_type: "reducing",
        informal_mode: "no_interest",
        is_active: "on",
        ledger_action: "manual_approval",
        loan_kind: "informal",
        loan_type: "personal",
        name: "Loan",
        next_emi_date: "2026-06-05",
        principal_amount: "10000",
        start_date: "2026-01-01",
        tenure_months: "12",
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.interest_rate).toBeDefined();
    }
  });

  it("rejects end date before start date and penalty field values", () => {
    const result = validateLoanForm(
      form({
        account_id: "account-1",
        emi_amount: "1000",
        end_date: "2025-01-01",
        interest_rate: "5",
        interest_type: "reducing",
        ledger_action: "manual_approval",
        loan_kind: "bank",
        loan_type: "personal",
        name: "Loan",
        next_emi_date: "2026-06-05",
        principal_amount: "10000",
        start_date: "2026-01-01",
        tenure_months: "12",
        penalty_amount: "-1",
        penalty_type: "invalid",
      }),
    );
    expect(result.ok).toBe(false);
  });

  it("rejects payment total mismatch and missing prepayment mode", () => {
    const result = validateLoanPaymentForm(
      form({
        account_id: "account-1",
        extra_amount: "0",
        interest_amount: "0",
        payment_date: "2026-06-05",
        payment_type: "extra",
        principal_amount: "50",
        total_amount: "100",
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.total_amount).toBeDefined();
      expect(result.state.fieldErrors?.prepayment_mode).toBeDefined();
    }
  });
});
