import { Money } from "@/shared/domain/value-objects";
import { numberFromNumeric } from "@/platform/supabase/normalize";
import { rowFromNewTransaction } from "@/shared/infrastructure/transaction-row.mapper";

import { loanFromRow } from "./loan-row.mapper";

import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { createClient } from "@/platform/supabase/server";
import type { LoanInput, LoanPaymentInput } from "../domain/loan.schema";
import type { LoanRepository, LoanPaymentRepository } from "../application/ports";
import type { NewTransaction } from "@/shared/application/records";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseLoanRepository
  implements LoanRepository, LoanPaymentRepository
{
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: LoanInput & { userId: string }) {
    const { error } = await this.supabase.from("loans").insert(rowFromLoanInput(input));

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
    is_active: input.isActive,
    lender_name: input.lenderName,
    loan_type: input.loanType,
    low_balance_threshold: input.lowBalanceThreshold,
    name: input.name,
    next_emi_date: input.nextEmiDate,
    notes: input.notes,
    outstanding_amount: input.outstandingAmount ?? input.principalAmount,
    principal_amount: input.principalAmount,
    start_date: input.startDate,
    tenure_months: input.tenureMonths,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
