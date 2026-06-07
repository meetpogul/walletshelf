import {
  HEALTH_BREAKDOWN_DESCRIPTIONS,
  HEALTH_BREAKDOWN_LABELS,
  SCORE_BAND_SUMMARIES,
} from "./constants";

import type {
  CategoryInsight,
  FinancialHealthScore,
  HealthScoreBreakdown,
  InsightTrendPoint,
  MonthlyReport,
  ScoreBand,
  TrendInsight,
} from "./types";
import type { Transaction } from "@/features/transactions/domain/types";

type HealthInput = {
  userId?: string | null;
  savingsRateScore?: number;
  budgetScore?: number;
  debtScore?: number;
  emergencyFundScore?: number;
  totalScore?: number;
  monthlyIncome?: number;
  monthlyExpense?: number;
  totalMonthlyEmi?: number;
  totalSaved?: number;
};

export function getScoreBand(score: number): ScoreBand {
  if (score >= 90) {
    return "excellent";
  }

  if (score >= 70) {
    return "good";
  }

  if (score >= 40) {
    return "fair";
  }

  return "needs_attention";
}

export function calculateSavingsRate(income: number, expense: number) {
  if (income <= 0) {
    return 0;
  }

  return Math.round(((income - expense) / income) * 100);
}

export function clampPercent(percent: number) {
  return Math.max(0, Math.min(100, percent));
}

export function buildFinancialHealthScore(
  input: HealthInput,
): FinancialHealthScore {
  const totalScore = Math.round(input.totalScore ?? 0);
  const band = getScoreBand(totalScore);

  return {
    band,
    breakdown: buildHealthBreakdown(input),
    monthlyExpense: input.monthlyExpense ?? 0,
    monthlyIncome: input.monthlyIncome ?? 0,
    summary: SCORE_BAND_SUMMARIES[band],
    totalMonthlyEmi: input.totalMonthlyEmi ?? 0,
    totalSaved: input.totalSaved ?? 0,
    totalScore,
    user_id: input.userId ?? null,
  };
}

export function buildMonthlyReport(
  transactions: Transaction[],
  now = new Date(),
): MonthlyReport {
  const monthKey = getMonthKey(now);
  const monthTransactions = transactions.filter((transaction) =>
    transaction.date.startsWith(monthKey),
  );
  const income = sumTransactions(monthTransactions, "income");
  const expense = sumTransactions(monthTransactions, "expense");

  return {
    expense,
    income,
    monthLabel: now.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    }),
    savings: income - expense,
    savingsRate: calculateSavingsRate(income, expense),
    topCategories: calculateCategoryInsights(monthTransactions),
  };
}

export function buildTrendPoints(
  transactions: Transaction[],
  now = new Date(),
  months = 6,
): InsightTrendPoint[] {
  const monthKeys = Array.from({ length: months }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - (months - 1 - index),
      1,
    );

    return getMonthKey(date);
  });

  return monthKeys.map((key) => {
    const monthTransactions = transactions.filter((transaction) =>
      transaction.date.startsWith(key),
    );
    const income = sumTransactions(monthTransactions, "income");
    const expense = sumTransactions(monthTransactions, "expense");

    return {
      expense,
      income,
      key,
      label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", {
        month: "short",
      }),
      savings: income - expense,
    };
  });
}

export function buildTrendInsights(
  points: InsightTrendPoint[],
): TrendInsight[] {
  const current = points.at(-1);
  const previous = points.at(-2);

  if (!current) {
    return [];
  }

  return [
    buildTrendInsight("Spending trend", current.expense, previous?.expense),
    buildTrendInsight("Income trend", current.income, previous?.income),
    buildTrendInsight("Savings trend", current.savings, previous?.savings),
  ];
}

export function calculateCategoryInsights(
  transactions: Transaction[],
): CategoryInsight[] {
  const expenseTransactions = transactions.filter(
    (transaction) => transaction.type === "expense",
  );
  const total = expenseTransactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0,
  );
  const totals = expenseTransactions.reduce<Map<string, CategoryInsight>>(
    (groups, transaction) => {
      const key = transaction.category_id ?? "uncategorized";
      const existing = groups.get(key);
      const amount = (existing?.amount ?? 0) + transaction.amount;

      groups.set(key, {
        amount,
        categoryId: transaction.category_id,
        label: transaction.categories?.name ?? "Uncategorized",
        percent:
          total > 0 ? clampPercent(Math.round((amount / total) * 100)) : 0,
      });

      return groups;
    },
    new Map(),
  );

  return [...totals.values()]
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 5);
}

function buildHealthBreakdown(input: HealthInput): HealthScoreBreakdown[] {
  const items: Array<[HealthScoreBreakdown["key"], number | undefined]> = [
    ["savings_rate", input.savingsRateScore],
    ["budget", input.budgetScore],
    ["debt", input.debtScore],
    ["emergency_fund", input.emergencyFundScore],
  ];

  return items.map(([key, score]) => ({
    description: HEALTH_BREAKDOWN_DESCRIPTIONS[key],
    key,
    label: HEALTH_BREAKDOWN_LABELS[key],
    score: Math.round(score ?? 0),
  }));
}

function buildTrendInsight(
  label: string,
  current: number,
  previous?: number,
): TrendInsight {
  if (previous === undefined || previous === 0) {
    return {
      direction: current === 0 ? "flat" : "new",
      label,
      message: current === 0 ? "No activity yet." : "New activity this month.",
      value: current,
    };
  }

  const diff = current - previous;
  const direction = diff > 0 ? "up" : diff < 0 ? "down" : "flat";

  return {
    direction,
    label,
    message:
      direction === "flat"
        ? "About the same as last month."
        : `${Math.abs(Math.round((diff / previous) * 100))}% ${
            direction === "up" ? "higher" : "lower"
          } than last month.`,
    value: current,
  };
}

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function sumTransactions(
  transactions: Transaction[],
  type: Transaction["type"],
) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}
