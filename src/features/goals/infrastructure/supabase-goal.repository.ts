import type { createClient } from "@/platform/supabase/server";
import type { GoalRepository } from "../application/ports";
import type { GoalInput } from "../domain/goal.schema";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseGoalRepository implements GoalRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: GoalInput & { userId: string }) {
    const { error } = await this.supabase.from("savings_goals").insert({
      color: input.color,
      current_amount: input.currentAmount,
      deadline: input.deadline,
      icon: input.icon,
      is_achieved: input.isAchieved,
      name: input.name,
      target_amount: input.targetAmount,
      user_id: input.userId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(
    goalId: string,
    input: GoalInput,
    untouched: readonly "current_amount"[] = [],
  ) {
    const { error } = await this.supabase
      .from("savings_goals")
      .update({
        color: input.color,
        // Linked income moves the saved figure.
        ...(untouched.includes("current_amount")
          ? {}
          : { current_amount: input.currentAmount }),
        deadline: input.deadline,
        icon: input.icon,
        is_achieved: input.isAchieved,
        name: input.name,
        target_amount: input.targetAmount,
      })
      .eq("id", goalId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(goalId: string) {
    const { error } = await this.supabase
      .from("savings_goals")
      .delete()
      .eq("id", goalId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setAchieved(goalId: string, isAchieved: boolean) {
    const { error } = await this.supabase
      .from("savings_goals")
      .update({ is_achieved: isAchieved })
      .eq("id", goalId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async recalculateCurrentAmount(goalId: string) {
    const { data, error } = await this.supabase
      .from("transactions")
      .select("amount")
      .eq("savings_goal_id", goalId)
      .eq("type", "income")
      .is("deleted_at", null);

    if (error) {
      throw new Error(error.message);
    }

    const currentAmount = (data ?? []).reduce(
      (total: number, row: { amount: unknown }) =>
        total + Number(row.amount ?? 0),
      0,
    );
    const { data: goal, error: goalError } = await this.supabase
      .from("savings_goals")
      .select("target_amount")
      .eq("id", goalId)
      .single();

    if (goalError) {
      throw new Error(goalError.message);
    }

    const { error: updateError } = await this.supabase
      .from("savings_goals")
      .update({
        current_amount: currentAmount,
        is_achieved: currentAmount >= Number(goal.target_amount ?? 0),
      })
      .eq("id", goalId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return currentAmount;
  }
}
