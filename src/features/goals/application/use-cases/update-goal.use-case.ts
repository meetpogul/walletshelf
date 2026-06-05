import type { GoalInput } from "../../domain/goal.schema";
import type { GoalRepository } from "../ports";

export class UpdateGoalUseCase {
  constructor(private readonly repository: GoalRepository) {}

  execute(goalId: string, input: GoalInput) {
    return this.repository.update(goalId, input);
  }
}
