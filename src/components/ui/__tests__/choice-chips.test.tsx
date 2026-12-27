import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChoiceChips } from "../choice-chips";

const registration = {
  name: "pick",
  onBlur: async () => undefined,
  onChange: async () => undefined,
  ref: () => undefined,
};
const choices = Array.from({ length: 10 }, (_, i) => ({
  id: `c${i}`,
  label: `Choice ${i}`,
}));

describe("ChoiceChips", () => {
  it("keeps the chosen one in view without adding a row", () => {
    render(
      <ChoiceChips
        choices={choices}
        legend="Category"
        limit={4}
        registration={registration}
        selected="c9"
      />,
    );

    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Choice 9" })).toBeChecked();
  });

  it("finds the rest in a searchable list", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(
      <ChoiceChips
        choices={choices}
        legend="Category"
        limit={4}
        onPick={onPick}
        registration={registration}
        selected="c1"
      />,
    );

    await user.click(screen.getByRole("button", { name: "All (10)" }));
    const list = screen.getByRole("dialog", { name: "Choose category" });
    expect(
      within(list).getByRole("button", { name: "Choice 1" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.type(within(list).getByLabelText("Search"), "zzz{Enter}");
    expect(within(list).getByText("Nothing matches.")).toBeVisible();

    await user.clear(within(list).getByLabelText("Search"));
    await user.type(within(list).getByLabelText("Search"), "choice 8");
    await user.click(within(list).getByRole("button", { name: "Choice 8" }));
    expect(onPick).toHaveBeenCalledWith("c8");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("announces its error", () => {
    render(
      <ChoiceChips
        choices={[{ id: "a", label: "Food", icon: "x" }]}
        error="Choose a category."
        legend="Category"
        registration={registration}
        selected=""
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Choose a category.");
    expect(
      screen.getByRole("group", { name: "Category" }),
    ).toHaveAccessibleDescription("Choose a category.");
  });
});
