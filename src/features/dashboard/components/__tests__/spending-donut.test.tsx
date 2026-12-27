import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { foldSpending, formatShare } from "../../domain/spending-slices";
import { SpendingDonut } from "../spending-donut";

const spending = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    name: `Category ${i + 1}`,
    icon: "",
    total: (count - i) * 100,
  }));

const rows = () =>
  within(screen.getByRole("list", { name: "Spending by category" }));

describe("SpendingDonut", () => {
  it("folds a long tail of categories into one slice", () => {
    expect(foldSpending(spending(7)).rest).toHaveLength(0);
    expect(foldSpending(spending(9)).shown).toHaveLength(6);
    expect(foldSpending(spending(9)).rest).toHaveLength(3);
    expect(formatShare(1, 1000)).toBe("<1%");
    expect(formatShare(1, 0)).toBe("0%");
  });

  it("shows shares of money in, then of spending", async () => {
    const user = userEvent.setup();
    render(<SpendingDonut categories={spending(2)} income={1000} />);

    expect(screen.getByText("Money in")).toBeVisible();
    expect(rows().getByRole("button", { name: /Left/ })).toHaveTextContent(
      "70%",
    );

    await user.click(screen.getByRole("button", { name: "Of spending" }));
    expect(screen.getByText("Spent")).toBeVisible();
    expect(rows().queryByRole("button", { name: /Left/ })).toBeNull();
    expect(
      rows().getByRole("button", { name: /Category 1/ }),
    ).toHaveTextContent("67%");
  });

  it("puts the chosen category in the middle, and lists the tail", async () => {
    const user = userEvent.setup();
    render(<SpendingDonut categories={spending(9)} income={0} />);

    const rest = rows().getByRole("button", { name: /Everything else/ });
    await user.click(rest);
    expect(rest).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("13% of spending")).toBeVisible();
    expect(
      within(
        screen.getByRole("list", { name: "Everything else" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(3);

    await user.click(rest);
    await user.unhover(rest);
    expect(screen.getByText("Spent")).toBeVisible();
  });

  it("follows the pointer and taps on the ring itself", () => {
    const { container } = render(
      <SpendingDonut categories={spending(2)} income={100} />,
    );
    const slice = container.querySelector('[data-slice="Category 2"]')!;

    fireEvent.pointerEnter(slice);
    expect(screen.getByText("33% of spending")).toBeVisible();
    fireEvent.pointerLeave(slice);
    expect(screen.queryByText("33% of spending")).toBeNull();
    fireEvent.click(slice);
    expect(screen.getByText("33% of spending")).toBeVisible();
    // Spending more than came in leaves only the split of spending.
    expect(screen.queryByRole("group", { name: "Show shares" })).toBeNull();
  });
});
