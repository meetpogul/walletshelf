"use client";

import { useSearchParams } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { FormSheet } from "@/components/ui/form-sheet";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useCategories } from "@/features/categories/hooks/use-categories";

import { BudgetFormContainer } from "./budget-form";
import { BudgetList } from "./budget-list";
import { useBudgets } from "../hooks/use-budgets";

export function BudgetsView() {
  const searchParams = useSearchParams();
  const edit = searchParams.get("edit") ?? undefined;
  const categories = useCategories();
  const budgets = useBudgets();
  const categoryRows = categories.data ?? [];
  const budgetRows = budgets.data ?? [];
  const editingBudget = budgetRows.find((budget) => budget.id === edit);

  if (budgets.isLoading && budgetRows.length === 0) {
    return <PageSkeleton variant="cards" />;
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        action={
          <FormSheet
            closeHref={editingBudget ? "/budgets" : undefined}
            modalId="budget"
            noun="budget"
            title={editingBudget ? "Edit budget" : "Add budget"}
          >
            <BudgetFormContainer
              key={editingBudget?.id ?? "new"}
              budget={editingBudget}
              categories={categoryRows}
              others={budgetRows}
            />
          </FormSheet>
        }
        description="Compare limits and spot categories that need attention."
        title="Budgets"
      />
      {budgets.needsInternet ? (
        <NeedsInternet reason="first-load" />
      ) : (
        <BudgetList budgets={budgetRows} />
      )}
    </div>
  );
}
