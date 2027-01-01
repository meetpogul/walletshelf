import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TransactionFormContainer } from "../transaction-form";
import { accountsFixture, categoriesFixture } from "./fixtures";

const complaint = () => screen.queryByText("Enter an amount greater than 0.");

function renderForm() {
  render(
    <TransactionFormContainer
      accounts={accountsFixture}
      categories={categoriesFixture}
    />,
  );
  return userEvent.setup();
}

describe("the amount of a new entry", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is not complained about for tapping the number pad", async () => {
    const user = renderForm();
    expect(screen.getByLabelText("Amount")).toHaveFocus();

    await user.click(screen.getByTestId("keypad-btn-4"));

    expect(screen.getByLabelText("Amount")).toHaveValue("4");
    expect(complaint()).toBeNull();
  });

  it("is not complained about for choosing Transfer first", async () => {
    const user = renderForm();

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(complaint()).toBeNull();
  });

  it.each([
    ["Save", false],
    ["Next", true],
  ])("drops the complaint from %s as the pad fills it", async (name, phone) => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: phone && query.includes("max-width"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = renderForm();
    await user.click(
      screen.getByRole("button", {
        name: phone ? "Next" : /^save/i,
      }),
    );
    expect(await screen.findByText(/greater than 0/)).toBeInTheDocument();

    await user.click(screen.getByTestId("keypad-btn-4"));

    expect(complaint()).toBeNull();
  });
});
