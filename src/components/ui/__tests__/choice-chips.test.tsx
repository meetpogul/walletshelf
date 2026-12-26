import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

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
  it("holds extra choices behind More, keeping the selected one in view", async () => {
    const user = userEvent.setup();
    render(
      <ChoiceChips
        choices={choices}
        layout="grid"
        legend="Category"
        limit={4}
        registration={registration}
        selected="c9"
      />,
    );

    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Choice 9" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getAllByRole("radio")).toHaveLength(10);
  });

  it("announces its error", () => {
    render(
      <ChoiceChips
        choices={[{ id: "a", label: "Cash", detail: "₹10", icon: "💵" }]}
        error="Choose an account."
        legend="Paid from"
        registration={registration}
        selected=""
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Choose an account.");
    expect(
      screen.getByRole("group", { name: "Paid from" }),
    ).toHaveAccessibleDescription("Choose an account.");
  });
});
