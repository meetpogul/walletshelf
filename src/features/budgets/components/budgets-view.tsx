"use client";

import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">Budgets</h1>
            <p className="text-muted-foreground text-sm">
              Compare limits and spot categories that need attention.
            </p>
          </div>
          <MobileFormDrawer
            modalId="budget"
            title={editingBudget ? "Edit budget" : "Add budget"}
            trigger={
              <Button asChild className="sm:hidden">
                <div>
                  <PlusIcon data-icon="inline-start" />
                  Add
                </div>
              </Button>
            }
          >
            <BudgetFormContainer
              budget={editingBudget}
              categories={categoryRows}
            />
          </MobileFormDrawer>
        </div>
        <BudgetList budgets={budgetRows} />
      </section>
      <aside id="add-budget" className="hidden scroll-mt-24 xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">
              {editingBudget ? "Edit budget" : "Add budget"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BudgetFormContainer
              budget={editingBudget}
              categories={categoryRows}
            />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
