import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TransactionList } from "../transaction-list";
import { transactionsFixture } from "./fixtures";

describe("TransactionList", () => {
  const groupedTransactions = [
    { ...transactionsFixture[0]!, date: "2026-05-08" },
    { ...transactionsFixture[1]!, date: "2026-05-07" },
  ];

  it("renders an empty state", () => {
    render(<TransactionList transactions={[]} />);

    expect(screen.getByText("No transactions yet")).toBeVisible();
    expect(
      screen.getByText(
        "Add one transaction and this becomes useful immediately.",
      ),
    ).toBeVisible();
  });

  it("groups full transaction rows and shows edit/delete controls", () => {
    render(<TransactionList transactions={groupedTransactions} />);

    expect(screen.getByText("Fri, 08 May 2026")).toBeVisible();
    expect(screen.getByText("Thu, 07 May 2026")).toBeVisible();
    expect(screen.getByText("Swiggy")).toBeVisible();
    expect(screen.getByText("Salary")).toBeVisible();
    expect(screen.getByText(/May salary/)).toBeVisible();
    expect(screen.getByText(/Food & Dining/)).toBeVisible();
    expect(screen.getAllByLabelText("Edit transaction")).toHaveLength(4);
    expect(screen.getAllByLabelText("Delete transaction")).toHaveLength(4);
    expect(
      screen.getAllByText(
        (content) => content.startsWith("-") && content.includes("450"),
      )[0],
    ).toBeVisible();
    expect(
      screen.getAllByText(
        (content) => content.startsWith("+") && content.includes("60,000"),
      )[0],
    ).toBeVisible();
  });

  it("shows where a transfer went and leaves it out of the day total", () => {
    render(
      <TransactionList
        transactions={[
          { ...transactionsFixture[0]!, date: "2026-05-08" },
          {
            ...transactionsFixture[0]!,
            id: "move",
            type: "transfer",
            amount: 700,
            date: "2026-05-08",
            merchant_name: null,
            categories: null,
            to_account_id: "account-cash",
            to_accounts: { name: "Cash Wallet" },
            syncPending: true,
          },
        ]}
      />,
    );

    expect(screen.getByText("SBI Savings → Cash Wallet")).toBeVisible();
    expect(screen.getByTestId("sync-pending-badge")).toBeVisible();
    expect(screen.getByRole("heading").nextSibling).toHaveTextContent("-₹450");
  });

  it("hides date groups and row actions in compact mode", () => {
    render(<TransactionList compact transactions={groupedTransactions} />);

    expect(screen.queryByText("Fri, 08 May 2026")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Edit transaction")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Delete transaction"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Swiggy")).toBeVisible();
  });

  it("falls back to category or generic transaction labels", () => {
    render(
      <TransactionList
        transactions={[
          {
            ...transactionsFixture[0]!,
            id: "category-fallback",
            merchant_name: null,
            note: null,
          },
          {
            ...transactionsFixture[0]!,
            id: "generic-fallback",
            merchant_name: null,
            note: null,
            categories: null,
          },
          {
            ...transactionsFixture[0]!,
            id: "account-fallback",
            merchant_name: null,
            note: null,
            accounts: null,
          },
        ]}
      />,
    );

    expect(screen.getAllByText("Food & Dining").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Transaction")[0]).toBeVisible();
    expect(screen.getAllByText("Account")[0]).toBeVisible();
  });

  it("renders 'Load More' button when transactions exceed 25 items and updates limit on click", async () => {
    const user = userEvent.setup();
    const longList = Array.from({ length: 26 }, (_, i) => ({
      ...transactionsFixture[0]!,
      id: `tx-${i}`,
      merchant_name: `Merchant ${i}`,
      date: "2026-05-08",
    }));

    render(<TransactionList transactions={longList} />);

    // Initially only 25 items should render
    expect(screen.getByText("Merchant 0")).toBeVisible();
    expect(screen.queryByText("Merchant 25")).not.toBeInTheDocument();

    // Verify "Load More" button is rendered
    const loadMoreBtn = screen.getByTestId("load-more-btn");
    expect(loadMoreBtn).toBeVisible();

    // Click "Load More" to render the 26th item
    await user.click(loadMoreBtn);
    expect(screen.getByText("Merchant 25")).toBeVisible();
    expect(screen.queryByTestId("load-more-btn")).not.toBeInTheDocument();
  });
});
