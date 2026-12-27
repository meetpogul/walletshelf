import { describe, expect, it } from "vitest";

import { filterHref, matchesFilters } from "../filter";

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

describe("account filter and address", () => {
  const transfer = { account_id: "a1", to_account_id: "a2" } as Transaction;

  it("counts a transfer for both of its accounts", () => {
    expect(matchesFilters(transfer, { accountId: "a1" })).toBe(true);
    expect(matchesFilters(transfer, { accountId: "a2" })).toBe(true);
    expect(matchesFilters(transfer, { accountId: "a3" })).toBe(false);
  });

  it("puts only the filters that are on into the address", () => {
    expect(filterHref({ type: "all", categoryId: "all" })).toBe(
      "/transactions",
    );
    expect(
      filterHref({
        accountId: "a1",
        categoryId: "c1",
        from: "2026-01-01",
        to: "2026-01-31",
        type: "expense",
      }),
    ).toBe(
      "/transactions?type=expense&category=c1&account=a1&from=2026-01-01&to=2026-01-31",
    );
  });
});
