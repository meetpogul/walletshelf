import { describe, expect, it } from "vitest";

import { scoreFinancialHealth } from "../health";

type Sources = Parameters<typeof scoreFinancialHealth>[0];

const budget = (remaining: number) =>
  ({ is_active: true, usage: { remaining } }) as Sources["budgets"][number];
const loan = (emi_amount: number) =>
  ({ is_active: true, emi_amount }) as Sources["loans"][number];
const goal = (current_amount: number) =>
  ({ current_amount }) as Sources["goals"][number];
const month = (income: number, expense: number) =>
  ({ income, expense }) as Sources["trendPoints"][number];

const parts = (sources: Partial<Sources>) =>
  scoreFinancialHealth({
    income: 0,
    expense: 0,
    budgets: [],
    loans: [],
    goals: [],
    trendPoints: [],
    ...sources,
  });

describe("scoreFinancialHealth", () => {
  it("adds up four parts of 25, each from the person's own figures", () => {
    const health = parts({
      income: 100000,
      expense: 85000,
      budgets: [budget(500), budget(-200)],
      loans: [loan(10000)],
      goals: [goal(60000)],
      trendPoints: [month(100000, 40000), month(0, 0)],
    });

    expect(health.breakdown.map((item) => item.score)).toEqual([
      13, 13, 20, 13,
    ]);
    expect(health.totalScore).toBe(59);
  });

  it("never goes past 25 a part or below nothing", () => {
    const health = parts({
      income: 1000,
      expense: 0,
      budgets: [budget(0)],
      goals: [goal(1000000)],
      trendPoints: [month(1000, 100)],
    });

    expect(health.breakdown.map((item) => item.score)).toEqual([
      25, 25, 25, 25,
    ]);
    expect(health.totalScore).toBe(100);
    expect(parts({ income: 100, expense: 500 }).breakdown[0]?.score).toBe(0);
  });

  it("gives nothing for budgets or savings that do not exist", () => {
    // No instalments is the one thing an empty account does have.
    expect(parts({}).breakdown.map((item) => item.score)).toEqual([
      0, 0, 25, 0,
    ]);
  });
});
