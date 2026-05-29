import type { GoalInput } from "../../domain/goal.schema";
import type { GoalRepository } from "../ports";

export class CreateGoalUseCase {
  constructor(private readonly repository: GoalRepository) {}

  execute(input: GoalInput, userId: string) {
    return this.repository.create({ ...input, userId });
  }
}
