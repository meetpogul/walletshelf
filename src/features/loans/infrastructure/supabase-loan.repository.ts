import { loanFromRow } from "./loan-row.mapper";

import type { createClient } from "@/platform/supabase/server";
import type { LoanInput } from "../domain/loan.schema";
import type {
  LoanPaymentRecord,
  LoanPaymentRepository,
  LoanRepository,
} from "../application/ports";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseLoanRepository
  implements LoanRepository, LoanPaymentRepository
{
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: LoanInput & { userId: string }) {
    const { error } = await this.supabase
      .from("loans")
      .insert(rowFromLoanInput(input));

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(
    loanId: string,
    input: LoanInput,
    untouched: readonly string[] = [],
  ) {
    const { error } = await this.supabase
      .from("loans")
      .update(changesFromLoanInput(input, untouched))
      .eq("id", loanId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setActive(loanId: string, isActive: boolean) {
    const { error } = await this.supabase
      .from("loans")
      .update({ is_active: isActive })
      .eq("id", loanId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async getPaymentLoan(loanId: string) {
    const { data, error } = await this.supabase
      .from("loans")
      .select("*")
      .eq("id", loanId)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return loanFromRow(data);
  }

  async applyPayment(
    requestId: string | null,
    loanId: string,
    payment: LoanPaymentRecord,
  ) {
    const { error } = await this.supabase.rpc("record_loan_payment", {
      p_id: requestId,
      p_loan_id: loanId,
      p_payment: {
        account_id: payment.accountId,
        category_id: payment.categoryId,
        close_status: payment.closeStatus,
        emi_amount: payment.emiAmount,
        expected_months_paid: payment.expectedMonthsPaid,
        expected_outstanding: payment.expectedOutstanding,
        extra_amount: payment.extraAmount,
        interest_amount: payment.interestAmount,
        merchant_name: payment.merchantName,
        next_emi_date: payment.nextEmiDate,
        note: payment.note,
        outstanding_after: payment.outstandingAfter,
        payment_date: payment.paymentDate,
        payment_type: payment.paymentType,
        prepayment_mode: payment.prepaymentMode,
        principal_amount: payment.principalAmount,
        splits: payment.splits.map((split) => ({
          amount: split.amount,
          category_id: split.categoryId,
          label: split.label,
        })),
        tenure_months: payment.tenureMonths,
        total_amount: payment.totalAmount,
      },
    });

    if (error) throw new Error(error.message);
  }
}

// An edit leaves alone what was not changed, and never restates the first date.
function changesFromLoanInput(input: LoanInput, untouched: readonly string[]) {
  return Object.fromEntries(
    Object.entries(rowFromLoanInput(input)).filter(
      ([column]) => column !== "first_emi_date" && !untouched.includes(column),
    ),
  );
}

function rowFromLoanInput(input: LoanInput & { userId?: string }) {
  return {
    account_id: input.accountId,
    emi_amount: input.emiAmount,
    emi_day: input.emiDay,
    emi_reminder_days: input.emiReminderDays,
    end_date: input.endDate,
    interest_rate: input.interestRate,
    interest_type: input.interestType,
    informal_mode: input.informalMode,
    is_active: input.isActive,
    ledger_action: input.ledgerAction,
    lender_name: input.lenderName,
    loan_kind: input.loanKind,
    loan_type: input.loanType,
    low_balance_threshold: input.lowBalanceThreshold,
    name: input.name,
    next_emi_date: input.nextEmiDate,
    first_emi_date: input.nextEmiDate,
    notes: input.notes,
    outstanding_amount: input.outstandingAmount ?? input.principalAmount,
    principal_amount: input.principalAmount,
    penalty_amount: input.penaltyAmount,
    penalty_type: input.penaltyType,
    start_date: input.startDate,
    tenure_months: input.tenureMonths,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
