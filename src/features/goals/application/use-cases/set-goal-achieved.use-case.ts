import type { GoalRepository } from "../ports";

export class SetGoalAchievedUseCase {
  constructor(private readonly repository: GoalRepository) {}

  execute(goalId: string, isAchieved: boolean) {
    return this.repository.setAchieved(goalId, isAchieved);
  }
}
