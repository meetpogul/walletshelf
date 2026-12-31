import type { DefaultValues } from "react-hook-form";
import type { Account } from "@/features/accounts/domain/types";
import type { Loan } from "@/features/loans/domain/types";

import type { LoanFormValues } from "@/features/loans/domain/loan.schema";

export function loanFormDefaults(
  loan: Loan | undefined,
  accounts: Account[],
  today: string,
): DefaultValues<LoanFormValues> {
  return {
    account_id:
      loan?.account_id ??
      accounts.find((account) => account.is_default)?.id ??
      accounts[0]?.id ??
      "",
    emi_amount: loan ? String(loan.emi_amount) : "",
    emi_day: loan ? String(loan.emi_day) : "1",
    emi_reminder_days: loan ? String(loan.emi_reminder_days) : "2",
    end_date: loan?.end_date ?? today,
    informal_mode: loan?.informal_mode ?? "",
    interest_rate: loan ? String(loan.interest_rate) : "",
    interest_type: loan?.interest_type ?? "reducing",
    is_active: loan?.is_active ?? true,
    ledger_action: loan?.ledger_action ?? "manual_approval",
    lender_name: loan?.lender_name ?? "",
    loan_kind: loan?.loan_kind ?? "bank",
    loan_type: loan?.loan_type ?? "personal",
    low_balance_threshold: loan?.low_balance_threshold
      ? String(loan.low_balance_threshold)
      : "",
    name: loan?.name ?? "",
    next_emi_date: loan?.next_emi_date ?? today,
    notes: loan?.notes ?? "",
    outstanding_amount: loan ? String(loan.outstanding_amount) : "",
    penalty_amount: loan?.penalty_amount ? String(loan.penalty_amount) : "",
    penalty_type: loan?.penalty_type ?? "flat_fee",
    principal_amount: loan ? String(loan.principal_amount) : "",
    start_date: loan?.start_date ?? today,
    tenure_months: loan ? String(loan.tenure_months) : "",
  };
}

export function parseAmount(value: unknown) {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

// The day of the month an EMI belongs to. 28 February on a loan due on the 31st
// is the short month, not a new day.
export function emiDay(
  nextEmiDate: string | undefined,
  loan?: { emi_day: number } | null,
) {
  const day = Number(nextEmiDate?.slice(8, 10) || "1");
  const next = new Date(`${nextEmiDate}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const monthEnd = next.getUTCDate() === 1;

  return loan && monthEnd && loan.emi_day > day ? loan.emi_day : day;
}

export function addMonthsClamped(dateKey: string, months: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const originalDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(originalDay, lastDay));
  // A half-typed start date, or a tenure far too long, has no end date.
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}
