import { describe, expect, it } from "vitest";

import { loanFormSchema, loanPaymentFormSchema } from "../loan.schema";

describe("loanFormSchema", () => {
  const base = {
    account_id: "account-1",
    emi_amount: "5000",
    emi_day: "5",
    emi_reminder_days: "2",
    end_date: "2027-01-01",
    interest_rate: "8.5",
    interest_type: "reducing",
    is_active: "true",
    informal_mode: "",
    ledger_action: "manual_approval",
    lender_name: "Bank",
    loan_kind: "bank",
    loan_type: "personal",
    low_balance_threshold: "",
    name: "Car loan",
    notes: "",
    outstanding_amount: "8000",
    next_emi_date: "2026-06-05",
    penalty_amount: "",
    penalty_type: "flat_fee",
    principal_amount: "10000",
    start_date: "2026-01-01",
    tenure_months: "12",
  };

  it("rejects paymentChargesFromForm with invalid JSON", () => {
    expect(() =>
      loanPaymentFormSchema.parse({
        account_id: "account-1",
        category_id: "",
        charges_json: "not-json",
        extra_amount: "0",
        interest_amount: "0",
        note: "",
        payment_date: "2026-06-05",
        payment_type: "emi",
        prepayment_mode: "",
        principal_amount: "1000",
        total_amount: "1000",
      }),
    ).toThrow("Payment charges are invalid");
  });

  it("rejects loanFormSchema when informal no-interest has non-zero rate", () => {
    expect(() =>
      loanFormSchema.parse({
        ...base,
        loan_kind: "informal",
        informal_mode: "no_interest",
        interest_rate: "5",
      }),
    ).toThrow("No-interest loans must use a 0% rate");
  });

  it("validates payment total matches charges breakdown", () => {
    expect(() =>
      loanPaymentFormSchema.parse({
        account_id: "account-1",
        category_id: "",
        charges_json: JSON.stringify([{ amount: 50, label: "Fee" }]),
        extra_amount: "0",
        interest_amount: "0",
        note: "",
        payment_date: "2026-06-05",
        payment_type: "emi",
        prepayment_mode: "",
        principal_amount: "1000",
        total_amount: "1000",
      }),
    ).toThrow("Payment total must equal principal, interest, and extra");
  });

  it("rejects extra/foreclosure payment without prepayment_mode", () => {
    expect(() =>
      loanPaymentFormSchema.parse({
        account_id: "account-1",
        category_id: "",
        charges_json: "[]",
        extra_amount: "0",
        interest_amount: "0",
        note: "",
        payment_date: "2026-06-05",
        payment_type: "extra",
        prepayment_mode: "",
        principal_amount: "0",
        total_amount: "100",
      }),
    ).toThrow("Choose how this payment changes the loan");
  });
});
