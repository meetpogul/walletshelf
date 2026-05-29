import { describe, expect, it } from "vitest";

import { CreateGoalUseCase } from "../use-cases/create-goal.use-case";
import { DeleteGoalUseCase } from "../use-cases/delete-goal.use-case";
import { RecalculateGoalUseCase } from "../use-cases/recalculate-goal.use-case";
import { SetGoalAchievedUseCase } from "../use-cases/set-goal-achieved.use-case";
import { UpdateGoalUseCase } from "../use-cases/update-goal.use-case";

import type { GoalRepository } from "../ports";
import type { GoalInput } from "../../domain/goal.schema";

class InMemoryGoalRepository implements GoalRepository {
  calls: string[] = [];

  async create(input: GoalInput & { userId: string }) {
    this.calls.push(`create:${input.userId}:${input.name}`);
  }

  async update(goalId: string, input: GoalInput) {
    this.calls.push(`update:${goalId}:${input.name}`);
  }

  async delete(goalId: string) {
    this.calls.push(`delete:${goalId}`);
  }

  async setAchieved(goalId: string, isAchieved: boolean) {
    this.calls.push(`achieved:${goalId}:${String(isAchieved)}`);
  }

  async recalculateCurrentAmount(goalId: string) {
    this.calls.push(`recalculate:${goalId}`);
    return 1500;
  }
}

const input: GoalInput = {
  color: null,
  currentAmount: 100,
  deadline: null,
  icon: null,
  isAchieved: false,
  name: "Emergency",
  targetAmount: 1000,
};

describe("goal use cases", () => {
  it("delegates goal mutations to the repository", async () => {
    const repository = new InMemoryGoalRepository();

    await new CreateGoalUseCase(repository).execute(input, "user-1");
    await new UpdateGoalUseCase(repository).execute("goal-1", {
      ...input,
      name: "Buffer",
    });
    await new SetGoalAchievedUseCase(repository).execute("goal-1", true);
    await new DeleteGoalUseCase(repository).execute("goal-1");
    await expect(
      new RecalculateGoalUseCase(repository).execute("goal-1"),
    ).resolves.toBe(1500);

    expect(repository.calls).toEqual([
      "create:user-1:Emergency",
      "update:goal-1:Buffer",
      "achieved:goal-1:true",
      "delete:goal-1",
      "recalculate:goal-1",
    ]);
  });
});
