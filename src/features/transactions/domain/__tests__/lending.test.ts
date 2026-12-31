import { describe, expect, it } from "vitest";

import { getDashboardSummary } from "@/features/dashboard/domain/summary";

import { localDateKey } from "../format";
import { isLending } from "../lending";

describe("lending", () => {
  it("is left out of what was earned and spent", () => {
    const today = localDateKey();
    const summary = getDashboardSummary([], [
      { amount: 100, date: today, type: "expense" },
      { amount: 5000, date: today, type: "expense", debt_event_id: "e1" },
      { amount: 900, date: today, type: "income", debt_event_id: "e2" },
    ] as never);

    expect(summary.monthlyExpense).toBe(100);
    expect(summary.monthlyIncome).toBe(0);
    expect(isLending({ debt_event_id: null })).toBe(false);
  });
});
