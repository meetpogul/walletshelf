import type { createClient } from "@/platform/supabase/server";
import type { DebtEventInput, DebtInput } from "../domain/debt.schema";
import type { DebtRepository } from "../application/ports";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseDebtRepository implements DebtRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(
    input: DebtInput & { userId: string },
    requestId: string | null = null,
  ) {
    const { error } = await this.supabase.rpc("create_debt_account", {
      p_account_id: input.accountId,
      p_amount: input.amount,
      p_due_date: input.dueDate,
      p_has_interest: input.hasInterest,
      p_interest_mode: input.interestMode,
      p_interest_rate: input.interestRate,
      p_note: input.note,
      p_opening_date: input.openingDate,
      p_person_name: input.personName,
      p_repayment_amount: input.repaymentAmount,
      p_repayment_enabled: input.repaymentEnabled,
      p_repayment_frequency: input.repaymentFrequency,
      p_repayment_interval_days: input.repaymentIntervalDays,
      p_repayment_start_date: input.repaymentStartDate,
      p_request_id: requestId,
      p_type: input.type,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(debtId: string, input: DebtInput) {
    const { error } = await this.supabase
      .from("debts")
      .update(rowFromDebtInput(input))
      .eq("id", debtId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setSettled(
    debtId: string,
    isSettled: boolean,
    settledAt: string | null,
  ) {
    const { error } = await this.supabase
      .from("debts")
      .update({ is_settled: isSettled, settled_at: settledAt })
      .eq("id", debtId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(debtId: string) {
    const deletedAt = new Date().toISOString();
    const { error } = await this.supabase
      .from("debts")
      .update({
        deleted_at: deletedAt,
        is_deleted: true,
        status: "archived",
      })
      .eq("id", debtId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async recordEvent(input: DebtEventInput, requestId: string | null = null) {
    const { error } = await this.supabase.rpc("record_debt_event", {
      p_account_id: input.accountId,
      p_allow_overpayment: input.allowOverpayment,
      p_amount: input.amount,
      p_debt_id: input.debtId,
      p_event_date: input.eventDate,
      p_event_type: input.eventType,
      p_notes: input.notes,
      p_reduces_side: input.reducesSide,
      p_request_id: requestId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }
}

function rowFromDebtInput(input: DebtInput & { userId?: string }) {
  return {
    amount: input.amount,
    account_id: input.accountId,
    due_date: input.dueDate,
    has_interest: input.hasInterest,
    interest_mode: input.interestMode,
    interest_rate: input.interestRate,
    is_settled: input.isSettled,
    note: input.note,
    opening_date: input.openingDate,
    person_name: input.personName,
    settled_at: input.isSettled ? new Date().toISOString() : null,
    repayment_amount: input.repaymentAmount,
    repayment_enabled: input.repaymentEnabled,
    repayment_frequency: input.repaymentFrequency,
    repayment_interval_days: input.repaymentIntervalDays,
    repayment_start_date: input.repaymentStartDate,
    status: input.isSettled ? "settled" : "active",
    type: input.type,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
