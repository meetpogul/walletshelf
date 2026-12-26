"use client";

import Link from "next/link";
import {
  CheckCircle2Icon,
  EyeIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { GOAL_STATUS_LABELS } from "@/features/goals/domain/constants";
import { calculateGoalProgress } from "@/features/goals/domain/progress";
import {
  deleteGoalAction,
  setGoalAchievedAction,
} from "@/features/goals/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Goal } from "@/features/goals/domain/types";

type GoalListProps = {
  goals: Goal[];
};

export function GoalList({ goals }: GoalListProps) {
  if (goals.length === 0) {
    return (
      <Empty
        description="Create a savings target to make progress visible."
        title="No goals yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {goals.map((goal) => {
        const progress = calculateGoalProgress(goal);

        return (
          <div
            className="border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5"
            key={goal.id}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">{goal.name}</h2>
                  <Badge
                    className={cn(
                      progress.status === "achieved" &&
                        "border-primary/20 bg-primary/10 text-primary",
                    )}
                  >
                    {GOAL_STATUS_LABELS[progress.status]}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  {goal.deadline
                    ? `Target by ${formatDate(goal.deadline)}`
                    : "No deadline"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 md:justify-end">
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatCurrency(goal.current_amount)} /{" "}
                    {formatCurrency(goal.target_amount)}
                  </p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {formatCurrency(progress.remaining)} remaining
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      aria-label="View goal"
                      href={`/planning/goals/${goal.id}`}
                    >
                      <EyeIcon />
                    </Link>
                  </Button>
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      aria-label="Edit goal"
                      href={`/planning?section=goals&goal=${goal.id}`}
                    >
                      <PencilIcon />
                    </Link>
                  </Button>
                  <OfflineActionForm
                    action={setGoalAchievedAction}
                    actionName="setGoalAchievedAction"
                    invalidateKeys={[["goals"], ["insights"]]}
                    store="goals"
                  >
                    <input name="id" type="hidden" value={goal.id} />
                    <input
                      name="isAchieved"
                      type="hidden"
                      value={goal.is_achieved ? "false" : "true"}
                    />
                    <Button
                      aria-label={
                        goal.is_achieved
                          ? "Mark goal active"
                          : "Mark goal achieved"
                      }
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      <CheckCircle2Icon />
                    </Button>
                  </OfflineActionForm>
                  <OfflineActionForm
                    action={deleteGoalAction}
                    actionName="deleteGoalAction"
                    confirmMessage={`Delete the goal ${goal.name}? You can't undo this.`}
                    invalidateKeys={[["goals"], ["insights"]]}
                    store="goals"
                  >
                    <input name="id" type="hidden" value={goal.id} />
                    <Button
                      aria-label="Delete goal"
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      <Trash2Icon />
                    </Button>
                  </OfflineActionForm>
                </div>
              </div>
            </div>
            <div className="bg-muted mt-4 h-2 overflow-hidden rounded-full">
              <div
                aria-label={`${Math.round(progress.percent)}% saved`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(progress.displayPercent)}
                className="bg-primary h-full rounded-full"
                role="progressbar"
                style={{ width: `${progress.displayPercent}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
