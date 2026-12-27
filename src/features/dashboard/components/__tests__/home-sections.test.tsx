import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const openDrawer = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ui/use-app-ui-state", () => ({
  useAppUiState: () => ({ setTransactionDrawerOpen: openDrawer }),
}));

import { AccountBalances } from "../account-balances";
import { MonthOverview } from "../month-overview";
import { QuickActions } from "../quick-actions";

describe("home sections", () => {
  it("opens the add form on the chosen kind of entry", async () => {
    const user = userEvent.setup();
    render(<QuickActions />);

    for (const type of ["expense", "income", "transfer"]) {
      await user.click(screen.getByRole("button", { name: `Add ${type}` }));
      expect(openDrawer).toHaveBeenLastCalledWith(true, type);
    }
  });

  it("sums up the month and where the money went", () => {
    render(
      <MonthOverview
        categories={[
          { name: "Food", icon: "🍔", total: 300 },
          { name: "Other", icon: "", total: 150 },
        ]}
        expense={450}
        income={250_000}
      />,
    );

    expect(screen.getByText("₹450")).toBeVisible();
    expect(screen.getByTitle("₹2,50,000")).not.toHaveTextContent("₹2,50,000");
    // Two categories and what is left.
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("says when nothing was spent and marks overspending", () => {
    render(<MonthOverview categories={[]} expense={90} income={0} />);

    expect(screen.getByText("No spending recorded this month.")).toBeVisible();
    expect(screen.getByText("-₹90")).toHaveClass("text-destructive");
  });

  it("lists account balances, or says how to start", () => {
    const { rerender } = render(<AccountBalances accounts={[]} />);
    expect(screen.getByText(/No accounts yet/)).toBeVisible();

    rerender(
      <AccountBalances
        accounts={
          [
            { id: "a", name: "Card", type: "credit_card", balance: -500 },
          ] as never
        }
      />,
    );
    expect(screen.getByText("-₹500")).toHaveClass("text-destructive");
    expect(screen.getByText("credit card")).toBeVisible();
  });
});
