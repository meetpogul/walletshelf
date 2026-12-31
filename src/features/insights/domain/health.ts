import { buildFinancialHealthScore } from "./metrics";

import type { FinancialHealthScore, InsightTrendPoint } from "./types";
import type { BudgetWithUsage } from "@/features/budgets/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Loan } from "@/features/loans/domain/types";

// Each of the four parts is worth up to 25 points.
const PART = 25;
// Keeping 30% of the month's income earns every savings point.
const GOOD_SAVINGS_RATE = 0.3;
// Instalments taking half the income, or more, earn no debt points.
const HEAVY_EMI_SHARE = 0.5;
// Three months of spending put aside earns every emergency point.
const EMERGENCY_MONTHS = 3;

type HealthSources = {
  income: number;
  expense: number;
  budgets: BudgetWithUsage[];
  loans: Loan[];
  goals: Goal[];
  // Recent months, so that the first days of a month are not the whole picture.
  trendPoints: InsightTrendPoint[];
};

export function scoreFinancialHealth({
  income,
  expense,
  budgets,
  loans,
  goals,
  trendPoints,
}: HealthSources): FinancialHealthScore {
  const active = budgets.filter((budget) => budget.is_active);
  const withinLimit = active.filter((budget) => budget.usage.remaining >= 0);
  const emi = loans
    .filter((loan) => loan.is_active)
    .reduce((sum, loan) => sum + loan.emi_amount, 0);
  const saved = goals.reduce((sum, goal) => sum + goal.current_amount, 0);
  const usualIncome = average(trendPoints.map((point) => point.income));
  const usualExpense = average(trendPoints.map((point) => point.expense));

  const savingsRateScore = points(
    income > 0 ? (income - expense) / income / GOOD_SAVINGS_RATE : 0,
  );
  const budgetScore = points(
    active.length ? withinLimit.length / active.length : 0,
  );
  const debtScore = points(
    emi <= 0
      ? 1
      : usualIncome > 0
        ? 1 - emi / usualIncome / HEAVY_EMI_SHARE
        : 0,
  );
  const emergencyFundScore = points(
    usualExpense > 0 ? saved / (usualExpense * EMERGENCY_MONTHS) : 0,
  );

  return buildFinancialHealthScore({
    budgetScore,
    debtScore,
    emergencyFundScore,
    monthlyExpense: expense,
    monthlyIncome: income,
    savingsRateScore,
    totalMonthlyEmi: emi,
    totalSaved: saved,
    totalScore: savingsRateScore + budgetScore + debtScore + emergencyFundScore,
  });
}

function points(share: number) {
  return Math.round(Math.max(0, Math.min(1, share)) * PART);
}

// Over the months that have anything in them.
function average(values: number[]) {
  const used = values.filter((value) => value > 0);

  return used.length
    ? used.reduce((sum, value) => sum + value, 0) / used.length
    : 0;
}
