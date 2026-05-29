import type { GoalRepository } from "../ports";

export class RecalculateGoalUseCase {
  constructor(private readonly repository: GoalRepository) {}

  execute(goalId: string) {
    return this.repository.recalculateCurrentAmount(goalId);
  }
}
