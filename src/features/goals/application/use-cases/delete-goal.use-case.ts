import type { GoalRepository } from "../ports";

export class DeleteGoalUseCase {
  constructor(private readonly repository: GoalRepository) {}

  execute(goalId: string) {
    return this.repository.delete(goalId);
  }
}
