import { revalidatePath } from "next/cache";

import { FINANCE_REVALIDATION_PATHS } from "@/shared/constants/routes";

export function revalidateFinancePaths() {
  FINANCE_REVALIDATION_PATHS.forEach((path) => revalidatePath(path));
}

export function revalidatePlanningDetailPaths({
  goalIds = [],
  projectIds = [],
}: {
  goalIds?: Array<string | null | undefined>;
  projectIds?: Array<string | null | undefined>;
}) {
  uniqueValues(goalIds).forEach((goalId) => {
    revalidatePath(`/planning/goals/${goalId}`);
  });
  uniqueValues(projectIds).forEach((projectId) => {
    revalidatePath(`/planning/projects/${projectId}`);
  });
}

export function revalidateLoanDetailPaths(loanId: string | null | undefined) {
  if (!loanId) {
    return;
  }

  revalidatePath(`/advanced-finance/loans/${loanId}`);
  revalidatePath(`/advanced-finance/loans/${loanId}/payment`);
}

function uniqueValues(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.filter(Boolean))) as string[];
}
