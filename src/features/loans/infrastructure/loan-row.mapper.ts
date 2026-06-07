import { numberFromNumeric } from "@/platform/supabase/normalize";

import type {
  InterestType,
  InformalLoanMode,
  Loan,
  LoanAnalytics,
  LoanKind,
  LoanLifecycleStatus,
  LoanPayment,
  LoanRateHistory,
  LoanPenaltyType,
  LoanPaymentType,
  LoanType,
} from "../domain/types";

export function loanFromRow(row: Record<string, unknown>): Loan {
  const outstandingAmount = numberFromNumeric(row.outstanding_amount);

  return {
    account_id: row.account_id ? String(row.account_id) : null,
    created_at: String(row.created_at),
    emi_amount: numberFromNumeric(row.emi_amount),
    emi_day: Number(row.emi_day ?? 1),
    emi_reminder_days: Number(row.emi_reminder_days ?? 2),
    end_date: String(row.end_date),
    id: String(row.id),
    interest_rate: numberFromNumeric(row.interest_rate),
    interest_type: isInterestType(row.interest_type)
      ? row.interest_type
      : "reducing",
    is_active:
      row.is_active === null || row.is_active === undefined
        ? outstandingAmount > 0
        : Boolean(row.is_active),
    lender_name: row.lender_name ? String(row.lender_name) : null,
    ledger_action:
      row.ledger_action === "auto_post" ? "auto_post" : "manual_approval",
    loan_kind: isLoanKind(row.loan_kind) ? row.loan_kind : "bank",
    loan_type: isLoanType(row.loan_type) ? row.loan_type : "other",
    informal_mode: isInformalMode(row.informal_mode) ? row.informal_mode : null,
    low_balance_threshold:
      row.low_balance_threshold === null ||
      row.low_balance_threshold === undefined
        ? null
        : numberFromNumeric(row.low_balance_threshold),
    months_paid: Number(row.months_paid ?? 0),
    name: String(row.name),
    next_emi_date: String(row.next_emi_date),
    first_emi_date: String(row.first_emi_date ?? row.next_emi_date),
    notes: row.notes ? String(row.notes) : null,
    outstanding_amount: outstandingAmount,
    principal_amount: numberFromNumeric(row.principal_amount),
    penalty_amount:
      row.penalty_amount === null || row.penalty_amount === undefined
        ? null
        : numberFromNumeric(row.penalty_amount),
    penalty_type: isPenaltyType(row.penalty_type) ? row.penalty_type : null,
    recurring_rule_id: row.recurring_rule_id
      ? String(row.recurring_rule_id)
      : null,
    start_date: String(row.start_date),
    status: isLifecycleStatus(row.status)
      ? row.status
      : Boolean(row.is_active)
        ? "active"
        : "closed",
    closed_at: row.closed_at ? String(row.closed_at) : null,
    tenure_months: Number(row.tenure_months ?? 1),
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}

function isLoanKind(value: unknown): value is LoanKind {
  return value === "bank" || value === "informal";
}

function isInformalMode(value: unknown): value is InformalLoanMode {
  return (
    value === "no_interest" ||
    value === "flat_interest" ||
    value === "interest_only" ||
    value === "reducing_balance"
  );
}

function isPenaltyType(value: unknown): value is LoanPenaltyType {
  return value === "flat_fee" || value === "compounding";
}

function isLifecycleStatus(value: unknown): value is LoanLifecycleStatus {
  return value === "active" || value === "closed" || value === "foreclosed";
}

export function loanAnalyticsFromRow(
  row: Record<string, unknown>,
): LoanAnalytics {
  const base = loanFromRow(row);

  return {
    ...base,
    estimated_months_to_finish:
      row.estimated_months_to_finish === null ||
      row.estimated_months_to_finish === undefined
        ? null
        : Number(row.estimated_months_to_finish),
    extra_paid: numberFromNumeric(row.extra_paid ?? 0),
    interest_paid: numberFromNumeric(row.interest_paid ?? 0),
    linked_account_balance:
      row.linked_account_balance === null ||
      row.linked_account_balance === undefined
        ? null
        : numberFromNumeric(row.linked_account_balance),
    low_balance_alert: Boolean(row.low_balance_alert),
    months_remaining: Number(row.months_remaining ?? 0),
    percent_paid: numberFromNumeric(row.percent_paid ?? 0),
    principal_paid: numberFromNumeric(row.principal_paid ?? 0),
    projected_finish_date: row.projected_finish_date
      ? String(row.projected_finish_date)
      : null,
    total_interest: numberFromNumeric(row.total_interest ?? 0),
    total_paid_so_far: numberFromNumeric(row.total_paid_so_far ?? 0),
    total_payable: numberFromNumeric(row.total_payable ?? 0),
  };
}

export function loanPaymentFromRow(row: Record<string, unknown>): LoanPayment {
  return {
    created_at: String(row.created_at),
    extra_amount: numberFromNumeric(row.extra_amount ?? 0),
    id: String(row.id),
    interest_amount: numberFromNumeric(row.interest_amount ?? 0),
    loan_id: String(row.loan_id),
    note: row.note ? String(row.note) : null,
    outstanding_after: numberFromNumeric(row.outstanding_after),
    payment_date: String(row.payment_date),
    payment_type: isLoanPaymentType(row.payment_type)
      ? row.payment_type
      : "emi",
    principal_amount: numberFromNumeric(row.principal_amount ?? 0),
    total_amount: numberFromNumeric(row.total_amount),
    transaction_id: row.transaction_id ? String(row.transaction_id) : null,
    user_id: String(row.user_id),
  };
}

export function loanRateHistoryFromRow(
  row: Record<string, unknown>,
): LoanRateHistory {
  return {
    changed_at: String(row.changed_at),
    created_at: String(row.created_at),
    id: String(row.id),
    loan_id: String(row.loan_id),
    new_emi:
      row.new_emi === null || row.new_emi === undefined
        ? null
        : numberFromNumeric(row.new_emi),
    new_rate: numberFromNumeric(row.new_rate),
    notes: row.notes ? String(row.notes) : null,
    old_emi:
      row.old_emi === null || row.old_emi === undefined
        ? null
        : numberFromNumeric(row.old_emi),
    old_rate: numberFromNumeric(row.old_rate),
  };
}

function isLoanType(value: unknown): value is LoanType {
  return (
    value === "home" ||
    value === "car" ||
    value === "personal" ||
    value === "education" ||
    value === "business" ||
    value === "gold" ||
    value === "other"
  );
}

function isInterestType(value: unknown): value is InterestType {
  return value === "reducing" || value === "flat";
}

function isLoanPaymentType(value: unknown): value is LoanPaymentType {
  return (
    value === "emi" ||
    value === "interest_only" ||
    value === "extra" ||
    value === "partial" ||
    value === "foreclosure"
  );
}
