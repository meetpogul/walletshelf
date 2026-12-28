import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EditFromAddress } from "../edit-transaction-sheet";

const address = vi.hoisted(() => ({ query: "" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(address.query),
}));
vi.mock("@/features/transactions/hooks/use-transactions", () => ({
  useTransaction: (id: string) => ({
    data: id === "known" ? { id } : undefined,
  }),
}));
vi.mock("@/features/accounts/hooks/use-accounts", () => ({
  useAccounts: () => ({}),
}));
vi.mock("@/features/categories/hooks/use-categories", () => ({
  useCategories: () => ({}),
}));
vi.mock("@/features/goals/hooks/use-goals", () => ({
  useGoals: () => ({}),
}));
vi.mock("@/features/projects/hooks/use-projects", () => ({
  useProjects: () => ({}),
}));
vi.mock("@/features/transactions/components/transaction-form", () => ({
  TransactionFormContainer: () => <p>the form</p>,
}));
vi.mock("@/features/transactions/components/delete-transaction-form", () => ({
  DeleteTransactionForm: () => null,
}));
vi.mock("@/components/ui/form-sheet", () => ({
  RouteSheet: ({ children }: { children: React.ReactNode }) => (
    <div role="dialog">{children}</div>
  ),
}));

describe("EditFromAddress", () => {
  it("opens the form for the transaction named in the address", () => {
    address.query = "edit=known";

    render(<EditFromAddress />);

    expect(screen.getByRole("dialog")).toHaveTextContent("the form");
  });

  it.each(["", "edit=gone"])("shows nothing for '%s'", (query) => {
    address.query = query;

    render(<EditFromAddress />);

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
