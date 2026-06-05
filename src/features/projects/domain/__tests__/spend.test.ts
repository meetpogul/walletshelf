import { describe, expect, it } from "vitest";

import { ProjectId } from "../value-objects/project-id";
import {
  calculateProjectSpendSummary,
  clampProjectProgress,
  transactionAppliesToProject,
} from "../spend";
import { projectFormSchema } from "../project.schema";
import { validateProjectForm } from "../validation";

import type { Transaction } from "@/features/transactions/domain/types";

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    account_id: "account-1",
    amount: 100,
    category_id: "cat-1",
    created_at: "2026-05-01T00:00:00.000Z",
    date: "2026-05-01",
    deleted_at: null,
    id: "tx",
    merchant_name: null,
    note: null,
    payment_method: null,
    project_id: "project-1",
    savings_goal_id: null,
    time: null,
    type: "expense",
    updated_at: "2026-05-01T00:00:00.000Z",
    user_id: "user-1",
    ...overrides,
  };
}

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("project domain", () => {
  it("calculates spend from active expense transactions only", () => {
    const project = { budget: 250, id: "project-1", is_active: true };
    const transactions = [
      tx({ amount: 100 }),
      tx({ amount: 200, id: "tx-2" }),
      tx({ amount: 50, deleted_at: "deleted", id: "tx-3" }),
      tx({ id: "tx-4", project_id: "other" }),
      tx({ id: "tx-5", type: "income" }),
    ];

    expect(calculateProjectSpendSummary(project, transactions)).toEqual({
      displayPercent: 100,
      percentUsed: 120,
      remaining: -50,
      spent: 300,
      status: "active",
    });
    expect(transactionAppliesToProject(project, transactions[0]!)).toBe(true);
    expect(transactionAppliesToProject(project, transactions[2]!)).toBe(false);
  });

  it("handles projects without budgets and archived state", () => {
    expect(
      calculateProjectSpendSummary(
        { budget: null, id: "project-1", is_active: false },
        [tx({ amount: 75 })],
      ),
    ).toEqual({
      displayPercent: null,
      percentUsed: null,
      remaining: null,
      spent: 75,
      status: "archived",
    });
    expect(clampProjectProgress(-1)).toBe(0);
    expect(clampProjectProgress(42)).toBe(42);
    expect(clampProjectProgress(120)).toBe(100);
  });

  it("validates project form values", () => {
    const result = validateProjectForm(
      form({
        budget: "10,000",
        color: " blue ",
        end_date: "2026-06-02",
        icon: " TR ",
        is_active: "on",
        name: " Trip ",
        notes: " Summer ",
        start_date: "2026-06-01",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        budget: 10000,
        color: "blue",
        endDate: "2026-06-02",
        icon: "TR",
        isActive: true,
        name: "Trip",
        notes: "Summer",
        startDate: "2026-06-01",
      });
    }
    expect(ProjectId.from(" project-1 ").value).toBe("project-1");
  });

  it("accepts already-normalized project schema values", () => {
    expect(
      projectFormSchema.safeParse({
        budget: null,
        color: null,
        end_date: null,
        icon: null,
        is_active: false,
        name: "Trip",
        notes: null,
        start_date: null,
      }).success,
    ).toBe(true);
    expect(
      projectFormSchema.safeParse({
        budget: "",
        color: "",
        end_date: "",
        icon: "",
        is_active: "false",
        name: "Trip",
        notes: "",
        start_date: "",
      }).success,
    ).toBe(true);
  });

  it("returns validation and id errors", () => {
    const result = validateProjectForm(
      form({ budget: "-1", end_date: "2026-01-01", start_date: "2026-02-01" }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.name).toBeDefined();
      expect(result.state.fieldErrors?.budget).toBeDefined();
      expect(result.state.fieldErrors?.end_date).toBeDefined();
    }
    expect(() => ProjectId.from(" ")).toThrow("project id is required.");
  });
});
