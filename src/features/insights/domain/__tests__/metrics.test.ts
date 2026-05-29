import { describe, expect, it } from "vitest";

import {
  buildMonthlyReport,
  buildFinancialHealthScore,
  buildTrendInsights,
  buildTrendPoints,
  calculateCategoryInsights,
  calculateSavingsRate,
  getScoreBand,
} from "../metrics";

import type { Transaction } from "@/features/transactions/domain/types";

const baseTransaction: Transaction = {
  account_id: "account-1",
  amount: 0,
  category_id: null,
  created_at: "created",
  date: "2026-05-01",
  deleted_at: null,
  id: "tx",
  merchant_name: null,
  note: null,
  payment_method: null,
  time: null,
  type: "expense",
  updated_at: "updated",
  user_id: "user-1",
};

describe("insight metrics", () => {
  it("maps score bands at boundaries", () => {
    expect(getScoreBand(0)).toBe("needs_attention");
    expect(getScoreBand(39)).toBe("needs_attention");
    expect(getScoreBand(40)).toBe("fair");
    expect(getScoreBand(69)).toBe("fair");
    expect(getScoreBand(70)).toBe("good");
    expect(getScoreBand(89)).toBe("good");
    expect(getScoreBand(90)).toBe("excellent");
    expect(getScoreBand(100)).toBe("excellent");
  });

  it("calculates savings rate for edge cases", () => {
    expect(calculateSavingsRate(0, 500)).toBe(0);
    expect(calculateSavingsRate(1000, 1200)).toBe(-20);
    expect(calculateSavingsRate(1000, 800)).toBe(20);
    expect(calculateSavingsRate(1000, 100)).toBe(90);
  });

  it("builds financial health defaults when view values are missing", () => {
    expect(buildFinancialHealthScore({})).toMatchObject({
      monthlyExpense: 0,
      monthlyIncome: 0,
      totalMonthlyEmi: 0,
      totalSaved: 0,
      totalScore: 0,
      user_id: null,
    });
  });

  it("builds a monthly report from current month transactions", () => {
    const report = buildMonthlyReport(
      [
        {
          ...baseTransaction,
          amount: 1000,
          category_id: null,
          id: "income",
          type: "income",
        },
        {
          ...baseTransaction,
          amount: 250,
          categories: {
            color: null,
            icon: null,
            id: "food",
            name: "Food",
            type: "expense",
          },
          category_id: "food",
          id: "expense",
        },
        {
          ...baseTransaction,
          amount: 999,
          date: "2026-04-01",
          id: "old",
        },
      ],
      new Date("2026-05-20T00:00:00"),
    );

    expect(report.income).toBe(1000);
    expect(report.expense).toBe(250);
    expect(report.savings).toBe(750);
    expect(report.savingsRate).toBe(75);
    expect(report.topCategories[0]).toMatchObject({
      amount: 250,
      label: "Food",
      percent: 100,
    });
  });

  it("calculates category percentages and clamps empty totals", () => {
    expect(calculateCategoryInsights([])).toEqual([]);
    expect(
      calculateCategoryInsights([
        { ...baseTransaction, amount: 0, id: "zero" },
      ]),
    ).toEqual([
      {
        amount: 0,
        categoryId: null,
        label: "Uncategorized",
        percent: 0,
      },
    ]);
    expect(
      calculateCategoryInsights([
        { ...baseTransaction, amount: 100, category_id: "small", id: "small" },
        { ...baseTransaction, amount: 300, category_id: "large", id: "large" },
      ]).map((category) => category.categoryId),
    ).toEqual(["large", "small"]);
  });

  it("builds trend labels for new, flat, increased, and decreased values", () => {
    expect(buildTrendInsights([])).toEqual([]);
    const noPrevious = buildTrendInsights([
      { expense: 100, income: 0, key: "2026-05", label: "May", savings: -100 },
    ]);
    expect(noPrevious[0]).toMatchObject({ direction: "new" });
    expect(
      buildTrendInsights([
        { expense: 0, income: 0, key: "2026-05", label: "May", savings: 0 },
      ])[0],
    ).toMatchObject({ direction: "flat", message: "No activity yet." });

    const flat = buildTrendInsights([
      { expense: 100, income: 500, key: "2026-04", label: "Apr", savings: 400 },
      { expense: 100, income: 500, key: "2026-05", label: "May", savings: 400 },
    ]);
    expect(flat[0]).toMatchObject({ direction: "flat" });

    const changed = buildTrendInsights([
      { expense: 100, income: 400, key: "2026-04", label: "Apr", savings: 300 },
      { expense: 150, income: 300, key: "2026-05", label: "May", savings: 150 },
    ]);
    expect(changed[0]).toMatchObject({ direction: "up" });
    expect(changed[1]).toMatchObject({ direction: "down" });
  });

  it("builds fixed trend points for the requested month window", () => {
    const points = buildTrendPoints(
      [{ ...baseTransaction, amount: 200, date: "2026-05-03" }],
      new Date("2026-05-20T00:00:00"),
      2,
    );

    expect(points).toHaveLength(2);
    expect(points[0]?.key).toBe("2026-04");
    expect(points[1]).toMatchObject({ expense: 200, key: "2026-05" });
  });
});
