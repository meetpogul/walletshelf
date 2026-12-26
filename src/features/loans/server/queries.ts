import "server-only";

import { createClient } from "@/platform/supabase/server";

import {
  loanAnalyticsFromRow,
  loanFromRow,
  loanPaymentFromRow,
  loanRateHistoryFromRow,
} from "../infrastructure/loan-row.mapper";
import { calculateLoanProgress } from "../domain/progress";

import type { Loan, LoanDetail } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getLoans(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("loan_analytics")
    .select("*")
    .order("next_emi_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? [])
    .map((row: Record<string, unknown>) => {
      const loan = loanAnalyticsFromRow(row);

      return { ...loan, progress: calculateLoanProgress(loan) };
    })
    .sort(
      (left: { is_active: boolean }, right: { is_active: boolean }) =>
        Number(right.is_active) - Number(left.is_active),
    );
}

export async function getLoanRows(supabase: SupabaseClient): Promise<Loan[]> {
  const { data, error } = await supabase
    .from("loans")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(loanFromRow);
}

export async function getLoanById(
  supabase: SupabaseClient,
  loanId: string,
): Promise<LoanDetail> {
  const { data, error } = await supabase
    .from("loan_analytics")
    .select("*")
    .eq("id", loanId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const loan = loanAnalyticsFromRow(data);
  const payments = await getLoanPayments(supabase, loan.id);
  const rateHistory = await getLoanRateHistory(supabase, loan.id);

  return {
    ...loan,
    payments,
    progress: calculateLoanProgress(loan),
    rate_history: rateHistory,
  };
}

export async function getLoanRateHistory(
  supabase: SupabaseClient,
  loanId: string,
) {
  const { data, error } = await supabase
    .from("loan_rate_history")
    .select("*")
    .eq("loan_id", loanId)
    .order("changed_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(loanRateHistoryFromRow);
}

export async function getLoanPayments(
  supabase: SupabaseClient,
  loanId: string,
) {
  const { data, error } = await supabase
    .from("loan_payments")
    .select("*")
    .eq("loan_id", loanId)
    .is("deleted_at", null)
    .order("payment_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(loanPaymentFromRow);
}
