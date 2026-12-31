import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TransactionFormContainer } from "../transaction-form";
import { accountsFixture, categoriesFixture } from "./fixtures";

function renderForm(
  props: Partial<Parameters<typeof TransactionFormContainer>[0]> = {},
) {
  const view = render(
    <TransactionFormContainer
      accounts={accountsFixture}
      categories={categoriesFixture}
      {...props}
    />,
  );

  return { form: () => view.container.querySelector("form")! };
}

describe("TransactionFormContainer opened for one account", () => {
  it.each([
    ["account-cash", "account-cash"],
    ["account-gone", "account-bank"],
  ])("starts on the account it was opened for (%s)", (asked, chosen) => {
    const { form } = renderForm({ initialAccountId: asked });

    expect(form()).toHaveFormValues({ account_id: chosen });
  });

  it("pays a checked card on Transfer, and goes back to it after", async () => {
    const user = userEvent.setup();
    const card = {
      ...accountsFixture[0]!,
      id: "account-card",
      name: "Card",
      type: "credit_card" as const,
    };
    const { form } = renderForm({
      accounts: [card, ...accountsFixture],
      initialAccountId: card.id,
      initialType: "income",
    });

    await user.click(screen.getByRole("button", { name: "Transfer" }));
    expect(form()).toHaveFormValues({
      account_id: "account-bank",
      to_account_id: "account-card",
    });

    await user.click(screen.getByRole("button", { name: "Income" }));
    expect(form()).toHaveFormValues({ account_id: "account-card" });
  });

  it("keeps a checked bank account under From on Transfer", async () => {
    const user = userEvent.setup();
    const { form } = renderForm({ initialAccountId: "account-cash" });

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(form()).toHaveFormValues({
      account_id: "account-cash",
      to_account_id: "account-bank",
    });
  });
});
