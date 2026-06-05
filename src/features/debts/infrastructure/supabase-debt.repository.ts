import type { createClient } from "@/platform/supabase/server";
import type { DebtInput } from "../domain/debt.schema";
import type { DebtRepository } from "../application/ports";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseDebtRepository implements DebtRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: DebtInput & { userId: string }) {
    const { error } = await this.supabase.from("debts").insert(rowFromDebtInput(input));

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

  async setSettled(debtId: string, isSettled: boolean, settledAt: string | null) {
    const { error } = await this.supabase
      .from("debts")
      .update({ is_settled: isSettled, settled_at: settledAt })
      .eq("id", debtId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(debtId: string) {
    const { error } = await this.supabase.from("debts").delete().eq("id", debtId);

    if (error) {
      throw new Error(error.message);
    }
  }
}

function rowFromDebtInput(input: DebtInput & { userId?: string }) {
  return {
    amount: input.amount,
    due_date: input.dueDate,
    is_settled: input.isSettled,
    note: input.note,
    person_name: input.personName,
    settled_at: input.isSettled ? new Date().toISOString() : null,
    type: input.type,
    ...(input.userId ? { user_id: input.userId } : {}),
  };
}
