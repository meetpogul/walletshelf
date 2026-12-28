import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { periodRange } from "@/features/transactions/domain/periods";

import { TransactionFilters } from "../transaction-filters";
import { categoriesFixture } from "./fixtures";

import type { Account } from "@/features/accounts/domain/types";
import type { Filters } from "@/features/transactions/domain/filter";

const accounts = [{ id: "a1", name: "Main Bank" }] as Account[];

function show(filters: Filters = {}) {
  const onChange = vi.fn();
  render(
    <TransactionFilters
      accounts={accounts}
      categories={categoriesFixture}
      filters={filters}
      onChange={onChange}
    />,
  );

  return onChange;
}

const more = () => screen.getByRole("button", { name: /More filters/ });

describe("TransactionFilters", () => {
  it("changes type and date period at once", async () => {
    const onChange = show();

    await userEvent.click(screen.getByRole("button", { name: "Income" }));
    expect(onChange).toHaveBeenLastCalledWith({ type: "income" });

    await userEvent.selectOptions(screen.getByLabelText("Date"), "month");
    expect(onChange).toHaveBeenLastCalledWith(periodRange("month"));

    await userEvent.selectOptions(screen.getByLabelText("Date"), "all");
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it("opens More filters for a custom range", async () => {
    show();

    await userEvent.selectOptions(screen.getByLabelText("Date"), "custom");

    expect(screen.getByRole("dialog", { name: "More filters" })).toBeVisible();
  });

  it("counts the hidden filters and removes one by its chip", async () => {
    const onChange = show({
      accountId: "a1",
      categoryId: "category-food",
      from: "2026-05-01",
      to: "2026-05-10",
    });

    expect(more()).toHaveTextContent("More filters (3)");
    expect(screen.getByText("01-05-2026 to 10-05-2026")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Remove filter Main Bank" }),
    );

    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        accountId: undefined,
        categoryId: "category-food",
      }),
    );
  });

  it("names an open-ended range", () => {
    show({ from: "2026-05-01" });
    expect(screen.getByText("From 01-05-2026")).toBeVisible();
  });

  it("applies the sheet's choices together", async () => {
    const onChange = show({ type: "expense" });
    await userEvent.click(more());
    const sheet = within(screen.getByRole("dialog"));

    await userEvent.selectOptions(
      sheet.getByLabelText("Category"),
      "category-food",
    );
    await userEvent.selectOptions(sheet.getByLabelText("Account"), "a1");
    await userEvent.type(sheet.getByLabelText("From date"), "01052026");
    await userEvent.type(sheet.getByLabelText("To date"), "10052026");
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));

    expect(onChange).toHaveBeenCalledWith({
      accountId: "a1",
      categoryId: "category-food",
      from: "2026-05-01",
      to: "2026-05-10",
      type: "expense",
    });
  });

  it("will not apply a range that runs backwards", async () => {
    show({ from: "2026-05-10", to: "2026-05-01" });

    await userEvent.click(more());

    expect(screen.getByRole("alert")).toHaveTextContent("after the To date");
    expect(screen.getByRole("button", { name: "Show results" })).toBeDisabled();
  });

  it("clears everything but the type", async () => {
    const onChange = show({ type: "expense", accountId: "a1" });
    await userEvent.click(more());

    await userEvent.click(screen.getByRole("button", { name: "Clear all" }));

    expect(onChange).toHaveBeenCalledWith({ type: "expense" });
  });
});
