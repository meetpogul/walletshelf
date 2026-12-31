import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDashboardSummary, getQuietSince, getUnaccounted } from "../summary";

import type { Transaction } from "@/features/transactions/domain/types";

const entry = (values: Partial<Transaction>) =>
  ({ amount: 100, type: "expense", ...values }) as Transaction;

describe("coming back after a gap", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-03-10T12:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("keeps balance corrections out of income and spending", () => {
    const rows = [
      entry({ date: "2027-03-02", is_adjustment: true, amount: 900 }),
      entry({
        date: "2027-03-02",
        is_adjustment: true,
        amount: 200,
        type: "income",
      }),
      entry({ date: "2027-03-03" }),
    ];

    expect(getUnaccounted(rows)).toBe(-700);
    expect(getDashboardSummary([], rows)).toMatchObject({
      monthlyExpense: 100,
      monthlyIncome: 0,
    });
  });

  it("notices when nothing has been entered for over a week", () => {
    expect(getQuietSince([entry({ date: "2027-01-28" })])).toBe("2027-01-28");
    expect(getQuietSince([entry({ date: "2027-03-05" })])).toBeNull();
    expect(getQuietSince([])).toBeNull();
  });
});
