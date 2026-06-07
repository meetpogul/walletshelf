import { GOAL_PROGRESS_COMPLETE } from "./constants";

import type { Goal, GoalProgress, GoalStatus } from "./types";

export function getGoalStatus(
  goal: Pick<Goal, "is_achieved" | "current_amount" | "target_amount">,
): GoalStatus {
  return goal.is_achieved || goal.current_amount >= goal.target_amount
    ? "achieved"
    : "active";
}

export function clampGoalProgress(percent: number) {
  return Math.min(Math.max(percent, 0), GOAL_PROGRESS_COMPLETE);
}

export function calculateGoalProgress(
  goal: Pick<Goal, "current_amount" | "target_amount" | "is_achieved">,
): GoalProgress {
  const percent =
    goal.target_amount > 0
      ? (goal.current_amount / goal.target_amount) * 100
      : 0;

  return {
    percent,
    displayPercent: clampGoalProgress(percent),
    remaining: Math.max(goal.target_amount - goal.current_amount, 0),
    status: getGoalStatus(goal),
  };
}
