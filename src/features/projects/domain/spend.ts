import type { Project, ProjectSpendSummary } from "./types";
import type { Transaction } from "@/features/transactions/domain/types";

export function clampProjectProgress(percent: number) {
  return Math.min(Math.max(percent, 0), 100);
}

export function transactionAppliesToProject(
  project: Pick<Project, "id">,
  transaction: Pick<Transaction, "type" | "project_id" | "deleted_at">,
) {
  return (
    transaction.type === "expense" &&
    transaction.project_id === project.id &&
    transaction.deleted_at === null
  );
}

export function calculateProjectSpendSummary(
  project: Pick<Project, "id" | "budget" | "is_active">,
  transactions: Transaction[],
): ProjectSpendSummary {
  const spent = transactions
    .filter((transaction) => transactionAppliesToProject(project, transaction))
    .reduce((total, transaction) => total + transaction.amount, 0);
  const percentUsed = project.budget ? (spent / project.budget) * 100 : null;

  return {
    spent,
    remaining: project.budget === null ? null : project.budget - spent,
    percentUsed,
    displayPercent:
      percentUsed === null ? null : clampProjectProgress(percentUsed),
    status: project.is_active ? "active" : "archived",
  };
}
