import type { GoalInput } from "../domain/goal.schema";

export type GoalRepository = {
  create(input: GoalInput & { userId: string }): Promise<void>;
  update(
    goalId: string,
    input: GoalInput,
    untouched?: readonly "current_amount"[],
  ): Promise<void>;
  delete(goalId: string): Promise<void>;
  setAchieved(goalId: string, isAchieved: boolean): Promise<void>;
  recalculateCurrentAmount(goalId: string): Promise<number>;
};
