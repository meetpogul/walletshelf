"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { MissingItem } from "@/components/ui/missing-item";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { GoalDetail } from "@/features/goals/components/goal-detail";
import { useGoal } from "@/features/goals/hooks/use-goals";

export function GoalDetailView({ id }: { id: string }) {
  const goal = useGoal(id);

  if (goal.isLoading && !goal.data) {
    return <PageSkeleton variant="detail" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <Button asChild className="w-fit" variant="ghost">
        <Link href="/planning?section=goals">
          <ArrowLeftIcon data-icon="inline-start" />
          Goals
        </Link>
      </Button>
      {goal.data ? (
        <GoalDetail goal={goal.data} />
      ) : (
        <MissingItem
          back="Back to goals"
          href="/planning?section=goals"
          noun="goal"
        />
      )}
    </div>
  );
}
