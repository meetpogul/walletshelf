import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const categoriesQueryMock = vi.hoisted(() => ({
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
  useAccounts: () => ({ data: undefined }),
}));
vi.mock("@/features/categories/hooks/use-categories", () => ({
  useCategories: () => categoriesQueryMock.result,
}));
vi.mock("@/features/transactions/hooks/use-transactions", () => ({
  useTransactions: () => transactionsQueryMock.result,
}));

vi.mock("../transaction-filters", () => ({
  TransactionFilters: ({
    filters,
    onChange,
  }: {
    filters: { type?: string };
    onChange: (next: { accountId?: string; type?: string }) => void;
  }) => (
    <button onClick={() => onChange({ accountId: "a1", type: "income" })}>
      Filters {filters.type ?? "all"}
    </button>
  ),
}));

vi.mock("../transaction-list", () => ({
  TransactionList: ({ transactions }: { transactions: unknown[] }) => (
    <div>Transactions {transactions.length}</div>
  ),
}));

import { TransactionsView } from "../transactions-view";

describe("TransactionsView", () => {
  beforeEach(() => {
    navigationMock.values = new Map();
    categoriesQueryMock.result = { data: [], isLoading: false };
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

  it("shows cached transactions with the filters in use", () => {
    navigationMock.values.set("type", "expense");
    transactionsQueryMock.result = { data: [{ id: "tx-1" }], isLoading: false };

    render(<TransactionsView />);

    expect(screen.getByText("Filters expense")).toBeVisible();
    expect(screen.getByText("Transactions 1")).toBeVisible();
  });

  it("puts chosen filters in the address", async () => {
    const replace = vi.spyOn(window.history, "replaceState");
    render(<TransactionsView />);

    await userEvent.click(screen.getByRole("button", { name: /Filters/ }));

    expect(replace).toHaveBeenCalledWith(
      null,
      "",
      "/transactions?type=income&account=a1",
    );
    replace.mockRestore();
  });

  it("offers to clear filters that match nothing", async () => {
    const replace = vi.spyOn(window.history, "replaceState");
    navigationMock.values.set("type", "transfer");
    render(<TransactionsView />);

    await userEvent.click(
      screen.getByRole("button", { name: "Clear filters" }),
    );

    expect(replace).toHaveBeenCalledWith(null, "", "/transactions");
    replace.mockRestore();
  });

  it("searches by name, category, account or amount", async () => {
    const user = userEvent.setup();
    transactionsQueryMock.result = {
      data: [
        { id: "tx-1", merchant_name: "Swiggy", amount: 450 },
        { id: "tx-2", categories: { name: "Travel" }, amount: 90 },
        { id: "tx-3", to_accounts: { name: "Wallet" }, amount: 500 },
      ],
      isLoading: false,
    };
    render(<TransactionsView />);
    const search = screen.getByLabelText("Search transactions");

    for (const term of ["swig", "travel", "wallet", "450"]) {
      await user.clear(search);
      await user.type(search, term);
      expect(screen.getByText("Transactions 1")).toBeVisible();
    }

    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.getByText(/Nothing matches/)).toBeVisible();
  });

  it("falls back to empty arrays before query data exists", () => {
    categoriesQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };
    transactionsQueryMock.result = {
      data: undefined as unknown as unknown[],
      isLoading: false,
    };

    render(<TransactionsView />);

    expect(screen.getByText("Filters all")).toBeInTheDocument();
    expect(screen.getByText("Transactions 0")).toBeVisible();
  });
});
