import { describe, expect, it } from "vitest";

import { matchesFilters } from "../filter";

import type { Transaction } from "../types";

const row = {
  category_id: "food",
  date: "2026-06-10",
  type: "expense",
} as Transaction;

describe("matchesFilters", () => {
  it("keeps every row when the filters are off", () => {
    expect(matchesFilters(row, {})).toBe(true);
    expect(
      matchesFilters(row, {
        categoryId: "all",
        from: "",
        to: "",
        type: "all",
      }),
    ).toBe(true);
  });

  it("keeps rows that match every filter", () => {
    expect(
      matchesFilters(row, {
        categoryId: "food",
        from: "2026-06-10",
        to: "2026-06-10",
        type: "expense",
      }),
    ).toBe(true);
  });

  it.each([
    { type: "income" },
    { categoryId: "travel" },
    { from: "2026-06-11" },
    { to: "2026-06-09" },
  ])("drops a row outside %o", (filters) => {
    expect(matchesFilters(row, filters)).toBe(false);
  });
});
