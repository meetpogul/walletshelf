import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const budgetsQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const categoriesQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const navigationMock = vi.hoisted(() => ({
  edit: null as string | null,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === "edit" ? navigationMock.edit : null),
  }),
}));

vi.mock("@/components/ui/mobile-form-drawer", () => ({
  MobileFormDrawer: ({
    children,
    title,
    trigger,
  }: {
    children: ReactNode;
    title: string;
    trigger: ReactNode;
  }) => (
    <div>
      <span>{title}</span>
      {trigger}
      {children}
    </div>
  ),
}));

vi.mock("@/features/categories/hooks/use-categories", () => ({
  useCategories: () => categoriesQueryMock.result,
}));

vi.mock("@/features/budgets/hooks/use-budgets", () => ({
  useBudgets: () => budgetsQueryMock.result,
}));

vi.mock("../budget-form", () => ({
  BudgetFormContainer: ({ budget }: { budget?: { id: string } }) => (
    <div>{budget ? `Form ${budget.id}` : "Form create"}</div>
  ),
}));

vi.mock("../budget-list", () => ({
  BudgetList: ({ budgets }: { budgets: unknown[] }) => (
    <div>Budgets {budgets.length}</div>
  ),
}));

import { BudgetsView } from "../budgets-view";

const budget = {
  id: "budget-1",
  amount: 5000,
  category_id: null,
  categories: null,
  created_at: "2026-05-01T00:00:00.000Z",
  deleted_at: null,
  end_date: null,
  is_active: true,
  period: "monthly",
  start_date: "2026-05-01",
  updated_at: "2026-05-01T00:00:00.000Z",
  usage: {
    percentUsed: 0,
    remaining: 5000,
    spent: 0,
    status: "safe",
    window: { from: "2026-05-01", to: "2026-05-31" },
  },
  user_id: "user-1",
};

describe("BudgetsView", () => {
  beforeEach(() => {
    navigationMock.edit = null;
    budgetsQueryMock.result = { data: [], isLoading: false };
    categoriesQueryMock.result = { data: [], isLoading: false };
  });

  it("renders loading state without cached budgets", () => {
    budgetsQueryMock.result = { data: [], isLoading: true };

    render(<BudgetsView />);

    expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
      "data-variant",
      "cards",
    );
  });

  it("renders empty budget state and create form", () => {
    render(<BudgetsView />);

    expect(screen.getByText("Budgets 0")).toBeVisible();
    expect(screen.getAllByText("Add budget")).toHaveLength(2);
    expect(screen.getAllByText("Form create")).toHaveLength(2);
  });

  it("falls back to empty arrays before query data exists", () => {
    budgetsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    categoriesQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };

    render(<BudgetsView />);

    expect(screen.getByText("Budgets 0")).toBeVisible();
    expect(screen.getAllByText("Form create")).toHaveLength(2);
  });

  it("renders edit state from cached budgets", () => {
    navigationMock.edit = "budget-1";
    budgetsQueryMock.result = { data: [budget], isLoading: false };

    render(<BudgetsView />);

    expect(screen.getByText("Budgets 1")).toBeVisible();
    expect(screen.getAllByText("Edit budget")).toHaveLength(2);
    expect(screen.getAllByText("Form budget-1")).toHaveLength(2);
  });
});
