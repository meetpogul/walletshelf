"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { MissingItem } from "@/components/ui/missing-item";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { BudgetDetail } from "@/features/budgets/components/budget-detail";
import { useBudget } from "@/features/budgets/hooks/use-budgets";

export function BudgetDetailView({ id }: { id: string }) {
  const budget = useBudget(id);

  if (budget.isLoading && !budget.data) {
    return <PageSkeleton variant="detail" />;
  }

  return (
    <div className="flex flex-col gap-5">
      <Button asChild className="w-fit" size="sm" variant="ghost">
        <Link href="/budgets">
          <ArrowLeftIcon data-icon="inline-start" />
          Budgets
        </Link>
      </Button>
      {budget.data ? (
        <BudgetDetail budget={budget.data} />
      ) : (
        <MissingItem back="Back to budgets" href="/budgets" noun="budget" />
      )}
    </div>
  );
}
