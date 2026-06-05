import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const accountsQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const categoriesQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const goalsQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const projectsQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const transactionsQueryMock = vi.hoisted(() => ({
  result: { data: [] as unknown[], isLoading: false },
}));
const navigationMock = vi.hoisted(() => ({
  values: new Map<string, string>(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => navigationMock.values.get(key) ?? null,
  }),
}));

vi.mock("@/features/accounts/hooks/use-accounts", () => ({
  useAccounts: () => accountsQueryMock.result,
}));
vi.mock("@/features/categories/hooks/use-categories", () => ({
  useCategories: () => categoriesQueryMock.result,
}));
vi.mock("@/features/goals/hooks/use-goals", () => ({
  useGoals: () => goalsQueryMock.result,
}));
vi.mock("@/features/projects/hooks/use-projects", () => ({
  useProjects: () => projectsQueryMock.result,
}));
vi.mock("@/features/transactions/hooks/use-transactions", () => ({
  useTransactions: () => transactionsQueryMock.result,
}));

vi.mock("../transaction-filters", () => ({
  TransactionFilters: ({ type }: { type?: string }) => (
    <div>Filters {type ?? "all"}</div>
  ),
}));

vi.mock("../transaction-form", () => ({
  TransactionFormContainer: ({ accounts }: { accounts: unknown[] }) => (
    <div>Form accounts {accounts.length}</div>
  ),
}));

vi.mock("../transaction-list", () => ({
  TransactionList: ({ transactions }: { transactions: unknown[] }) => (
    <div>Transactions {transactions.length}</div>
  ),
}));

import { TransactionsView } from "../transactions-view";

const account = {
  balance: 100,
  created_at: "2026-05-01T00:00:00.000Z",
  deleted_at: null,
  id: "account-1",
  is_active: true,
  is_default: true,
  name: "Main",
  type: "bank",
  updated_at: "2026-05-01T00:00:00.000Z",
  user_id: "user-1",
};

describe("TransactionsView", () => {
  beforeEach(() => {
    navigationMock.values = new Map();
    accountsQueryMock.result = { data: [], isLoading: false };
    categoriesQueryMock.result = { data: [], isLoading: false };
    goalsQueryMock.result = { data: [], isLoading: false };
    projectsQueryMock.result = { data: [], isLoading: false };
    transactionsQueryMock.result = { data: [], isLoading: false };
  });

  it("renders loading state without cached transactions", () => {
    transactionsQueryMock.result = { data: [], isLoading: true };

    render(<TransactionsView />);

    expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
      "data-variant",
      "list",
    );
  });

  it("renders cached transactions with the add form", () => {
    navigationMock.values.set("type", "expense");
    accountsQueryMock.result = { data: [account], isLoading: false };
    transactionsQueryMock.result = { data: [{ id: "tx-1" }], isLoading: false };

    render(<TransactionsView />);

    expect(screen.getByText("Filters expense")).toBeVisible();
    expect(screen.getByText("Transactions 1")).toBeVisible();
    expect(screen.getByText("Form accounts 1")).toBeVisible();
  });

  it("renders no-account empty state for the side form", () => {
    render(<TransactionsView />);

    expect(screen.getByText("Transactions 0")).toBeVisible();
    expect(screen.getByText("No account yet")).toBeVisible();
    expect(screen.getByRole("link", { name: "Add account" })).toHaveAttribute(
      "href",
      "/accounts",
    );
  });

  it("falls back to empty arrays before query data exists", () => {
    accountsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    categoriesQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    goalsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    projectsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    transactionsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };

    render(<TransactionsView />);

    expect(screen.getByText("Filters all")).toBeVisible();
    expect(screen.getByText("Transactions 0")).toBeVisible();
  });
});
