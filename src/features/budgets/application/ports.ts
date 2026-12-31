import type { BudgetInput } from "../domain/budget.schema";

export type BudgetRepository = {
  create(input: BudgetInput & { userId: string }): Promise<void>;
  update(budgetId: string, input: BudgetInput): Promise<void>;
  setActive(budgetId: string, isActive: boolean): Promise<void>;
  // Whether another budget already limits this category over this period.
  hasSame(
    input: Pick<BudgetInput, "categoryId" | "period">,
    exceptId?: string,
  ): Promise<boolean>;
  softDelete(budgetId: string, deletedAt: string): Promise<void>;
};
