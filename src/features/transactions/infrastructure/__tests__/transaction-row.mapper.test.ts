import { describe, expect, it } from "vitest";

import {
  mutationTransactionFromRow,
  rowFromNewTransaction,
  rowFromTransactionChanges,
} from "../transaction-row.mapper";

describe("transaction row mapper", () => {
  it("maps Supabase rows into mutation transactions", () => {
    expect(
      mutationTransactionFromRow({
        account_id: "account-1",
        amount: "450",
        category_id: null,
        date: "2026-05-18",
        deleted_at: null,
        id: "transaction-1",
        is_recurring: true,
        merchant_name: "",
        note: "Lunch",
        project_id: "project-1",
        recurring_id: "rule-1",
        savings_goal_id: "goal-1",
        type: "income",
      }),
    ).toMatchObject({
      account_id: "account-1",
      amount: 450,
      category_id: null,
      is_recurring: true,
      merchant_name: null,
      note: "Lunch",
      project_id: "project-1",
      recurring_id: "rule-1",
      savings_goal_id: "goal-1",
      type: "income",
    });
  });

  it("maps Supabase rows into mutation transactions with full fields", () => {
    expect(
      mutationTransactionFromRow({
        account_id: "account-1",
        category_id: "category-1",
        date: "2026-05-18",
        deleted_at: "2026-05-18T00:00:00.000Z",
        id: "transaction-1",
        merchant_name: "Swiggy",
        note: null,
        type: "expense",
      }),
    ).toMatchObject({
      amount: 0, // Fallback amount
      category_id: "category-1",
      deleted_at: "2026-05-18T00:00:00.000Z",
      is_recurring: false, // Fallback
      merchant_name: "Swiggy",
      note: null, // Falsy note
      type: "expense",
    });
  });

  it("maps domain payloads into persistence rows", () => {
    const changes = {
      account_id: "account-1",
      amount: 450,
      category_id: "category-1",
      date: "2026-05-18",
      is_recurring: true,
      merchant_name: "Swiggy",
      note: "Lunch",
      project_id: "project-1",
      recurring_id: "rule-1",
      savings_goal_id: "goal-1",
      type: "expense" as const,
    };

    expect(rowFromTransactionChanges(changes)).toEqual(changes);
    expect(rowFromNewTransaction({ ...changes, user_id: "user-1" })).toEqual({
      ...changes,
      user_id: "user-1",
    });
    expect(
      rowFromNewTransaction({
        ...changes,
        id: "transaction-1",
        user_id: "user-1",
      }),
    ).toEqual({
      ...changes,
      id: "transaction-1",
      user_id: "user-1",
    });
  });

  it("omits recurring columns for ordinary transaction updates", () => {
    expect(
      rowFromTransactionChanges({
        account_id: "account-1",
        amount: 450,
        category_id: "category-1",
        date: "2026-05-18",
        merchant_name: "Swiggy",
        note: "Lunch",
        type: "expense",
      }),
    ).not.toHaveProperty("recurring_id");
  });

  it("handles explicit undefined values for recurring fields", () => {
    const row = rowFromTransactionChanges({
      account_id: "account-1",
      amount: 450,
      category_id: "category-1",
      date: "2026-05-18",
      merchant_name: "Swiggy",
      note: "Lunch",
      project_id: undefined,
      savings_goal_id: undefined,
      type: "expense",
      is_recurring: undefined,
      recurring_id: undefined,
      scheduled_event_id: undefined,
      loan_id: undefined,
      debt_id: undefined,
      debt_event_id: undefined,
      subscription_id: undefined,
      foreign_amount: undefined,
      foreign_currency: undefined,
      exchange_rate: undefined,
      rate_source: undefined,
    });

    expect(row).toHaveProperty("is_recurring", false);
    expect(row).toHaveProperty("recurring_id", null);
    expect(row).toHaveProperty("project_id", null);
    expect(row).toHaveProperty("savings_goal_id", null);
    expect(row).toHaveProperty("scheduled_event_id", null);
    expect(row).toHaveProperty("loan_id", null);
    expect(row).toHaveProperty("debt_id", null);
    expect(row).toHaveProperty("debt_event_id", null);
    expect(row).toHaveProperty("subscription_id", null);
    expect(row).toHaveProperty("foreign_amount", null);
    expect(row).toHaveProperty("foreign_currency", null);
    expect(row).toHaveProperty("exchange_rate", null);
    expect(row).toHaveProperty("rate_source", null);
  });

  it("preserves all Phase 10 transaction linkage values", () => {
    expect(
      rowFromTransactionChanges({
        account_id: "account-1",
        amount: 450,
        category_id: null,
        date: "2026-06-06",
        debt_event_id: "event-1",
        debt_id: "debt-1",
        exchange_rate: 84.25,
        foreign_amount: 10,
        foreign_currency: "USD",
        loan_id: "loan-1",
        merchant_name: null,
        note: null,
        rate_source: "manual",
        scheduled_event_id: "schedule-event-1",
        subscription_id: "subscription-1",
        type: "expense",
      }),
    ).toMatchObject({
      debt_event_id: "event-1",
      debt_id: "debt-1",
      exchange_rate: 84.25,
      foreign_amount: 10,
      foreign_currency: "USD",
      loan_id: "loan-1",
      rate_source: "manual",
      scheduled_event_id: "schedule-event-1",
      subscription_id: "subscription-1",
    });
  });
});
