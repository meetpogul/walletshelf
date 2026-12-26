import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const accountsQueryMock = vi.hoisted(() => ({
  result: {
    data: [] as unknown[],
    isLoading: false,
  },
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

vi.mock("@/features/accounts/components/account-form", () => ({
  AccountFormContainer: ({ account }: { account?: { name: string } }) => (
    <div>{account ? `Form ${account.name}` : "Form create"}</div>
  ),
}));

vi.mock("@/platform/sync/use-outbox", () => ({ useOutbox: () => [] }));

vi.mock("@/features/accounts/hooks/use-accounts", () => ({
  useAccounts: () => accountsQueryMock.result,
}));

import { AccountsView } from "../accounts-view";

const accounts = [
  {
    id: "account-1",
    user_id: "user-1",
    name: "Main Bank",
    type: "bank" as const,
    balance: 1200,
    color: null,
    icon: null,
    is_default: true,
    is_active: true,
    created_at: "2026-05-01T00:00:00.000Z",
    updated_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
  },
  {
    id: "account-2",
    user_id: "user-1",
    name: "Credit Card",
    type: "credit_card" as const,
    balance: -50,
    color: null,
    icon: null,
    is_default: false,
    is_active: true,
    created_at: "2026-05-01T00:00:00.000Z",
    updated_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
  },
];

describe("AccountsView", () => {
  beforeEach(() => {
    navigationMock.edit = null;
    accountsQueryMock.result = { data: [] as unknown[], isLoading: false };
  });

  it("renders loading state", () => {
    accountsQueryMock.result = { data: [] as unknown[], isLoading: true };

    render(<AccountsView />);

    expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
      "data-variant",
      "list",
    );
  });

  it("renders empty state", () => {
    render(<AccountsView />);

    expect(screen.getByText("No accounts yet")).toBeVisible();
    expect(screen.getAllByText("Add account")).toHaveLength(2);
  });

  it("renders cached accounts and edit form state", () => {
    navigationMock.edit = "account-2";
    accountsQueryMock.result = { data: accounts, isLoading: false };

    render(<AccountsView />);

    expect(screen.getByText("Main Bank")).toBeVisible();
    expect(screen.getByText("Credit Card")).toBeVisible();
    expect(screen.getByText("Default")).toBeVisible();
    expect(screen.getByLabelText("Edit Credit Card")).toHaveAttribute(
      "href",
      "/accounts?edit=account-2",
    );
    expect(screen.getByLabelText("Delete Main Bank")).toBeVisible();
    expect(screen.getAllByText("Edit account")).toHaveLength(2);
    expect(screen.getAllByText("Form Credit Card")).toHaveLength(2);
  });
});
