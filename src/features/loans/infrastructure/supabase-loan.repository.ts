import { Money } from "@/shared/domain/value-objects";
import { numberFromNumeric } from "@/platform/supabase/normalize";
import { rowFromNewTransaction } from "@/shared/infrastructure/transaction-row.mapper";

import { loanFromRow } from "./loan-row.mapper";

import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { createClient } from "@/platform/supabase/server";
import type { LoanInput, LoanPaymentInput } from "../domain/loan.schema";
import type {
  LoanRepository,
  LoanPaymentRepository,
} from "../application/ports";
import type { NewTransaction } from "@/shared/application/records";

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

  async update(loanId: string, input: LoanInput) {
    const { error } = await this.supabase
      .from("loans")
      .update(rowFromLoanInput(input))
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

  async getAccountBalance(accountId: AccountId) {
    const { data, error } = await this.supabase
      .from("accounts")
      .select("balance")
      .eq("id", accountId.value)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return Money.from(numberFromNumeric(data.balance));
  }

  async setAccountBalance(accountId: AccountId, balance: Money) {
    const { error } = await this.supabase
      .from("accounts")
      .update({ balance: balance.amount })
      .eq("id", accountId.value);

    if (error) {
      throw new Error(error.message);
    }
  }

  async insertTransaction(transaction: NewTransaction) {
    const { data, error } = await this.supabase
      .from("transactions")
      .insert(rowFromNewTransaction(transaction))
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return { id: String(data.id) };
  }

  async softDeleteTransaction(transactionId: string, deletedAt: string) {
    const { error } = await this.supabase
      .from("transactions")
      .update({ deleted_at: deletedAt })
      .eq("id", transactionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async insertPayment(
    loanId: string,
    userId: string,
    input: LoanPaymentInput & {
      transactionId: string;
      outstandingAfter: number;
    },
  ) {
    const { error } = await this.supabase.from("loan_payments").insert({
      extra_amount: input.extraAmount,
      interest_amount: input.interestAmount,
      loan_id: loanId,
      note: input.note,
      outstanding_after: input.outstandingAfter,
      payment_date: input.paymentDate,
      payment_type: input.paymentType,
      principal_amount: input.principalAmount,
      total_amount: input.totalAmount,
      transaction_id: input.transactionId,
      user_id: userId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async insertTransactionSplits(
    transactionId: string,
    splits: Array<{
      amount: number;
      categoryId: string | null;
      label: string;
    }>,
  ) {
    const rows = splits
      .filter((split) => split.amount > 0)
      .map((split) => ({
        amount: split.amount,
        category_id: split.categoryId,
        label: split.label,
        transaction_id: transactionId,
      }));

    if (rows.length === 0) return;

    const { error } = await this.supabase
      .from("transaction_splits")
      .insert(rows);

    if (error) throw new Error(error.message);
  }

  async insertPrepayment(input: {
    amount: number;
    loanId: string;
    mode: "reduce_emi" | "reduce_tenure";
    notes: string | null;
    paymentDate: string;
    transactionId: string;
  }) {
    const { error } = await this.supabase.from("loan_prepayments").insert({
      amount: input.amount,
      loan_id: input.loanId,
      notes: input.notes,
      payment_date: input.paymentDate,
      prepayment_mode: input.mode,
      transaction_id: input.transactionId,
    });

    if (error) throw new Error(error.message);
  }

  async updateLoanPaymentState(
    loanId: string,
    state: {
      emiAmount: number;
      monthsPaid: number;
      nextEmiDate: string;
      outstandingAmount: number;
      tenureMonths: number;
    },
  ) {
    const { error } = await this.supabase
      .from("loans")
      .update({
        emi_amount: state.emiAmount,
        months_paid: state.monthsPaid,
        next_emi_date: state.nextEmiDate,
        outstanding_amount: state.outstandingAmount,
        tenure_months: state.tenureMonths,
      })
      .eq("id", loanId);

    if (error) throw new Error(error.message);
  }

  async softDeletePrepaymentByTransaction(
    transactionId: string,
    deletedAt: string,
  ) {
    const { error } = await this.supabase
      .from("loan_prepayments")
      .update({ deleted_at: deletedAt, is_deleted: true })
      .eq("transaction_id", transactionId);

    if (error) throw new Error(error.message);
  }

  async softDeletePaymentByTransaction(
    transactionId: string,
    deletedAt: string,
  ) {
    const { error } = await this.supabase
      .from("loan_payments")
      .update({ deleted_at: deletedAt })
      .eq("transaction_id", transactionId);

    if (error) throw new Error(error.message);
  }

  async closeLoan(
    loanId: string,
    status: "closed" | "foreclosed",
    closedAt: string,
  ) {
    const { error } = await this.supabase
      .from("loans")
      .update({
        closed_at: closedAt,
        is_active: false,
        outstanding_amount: 0,
        status,
      })
      .eq("id", loanId);

    if (error) throw new Error(error.message);
  }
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
