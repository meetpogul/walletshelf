import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { localDateKey } from "@/features/transactions/domain/format";
import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    useActionState: vi.fn(() => [
      actionStateMock.state,
      actionStateMock.formAction,
      actionStateMock.pending,
    ]),
  };
});

import { TransactionFormContainer } from "../transaction-form";
import {
  accountsFixture,
  categoriesFixture,
  transactionsFixture,
} from "./fixtures";

const goals = [
  {
    color: null,
    created_at: "created",
    current_amount: 0,
    deadline: null,
    icon: null,
    id: "goal-1",
    is_achieved: false,
    name: "Emergency",
    target_amount: 1000,
    updated_at: "updated",
    user_id: "user-1",
  },
];
const projects = [
  {
    budget: 1000,
    color: null,
    created_at: "created",
    end_date: null,
    icon: null,
    id: "project-1",
    is_active: true,
    name: "Trip",
    notes: null,
    start_date: null,
    updated_at: "updated",
    user_id: "user-1",
  },
];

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

  return { ...view, form: () => view.container.querySelector("form")! };
}

const save = () => screen.getByRole("button", { name: /^(save|update)/i });

describe("TransactionFormContainer", () => {
  beforeEach(() => {
    resetActionState();
    actionStateMock.formAction.mockClear();
  });

  it("needs only an amount: account, category and date are preselected", () => {
    const { form } = renderForm();

    expect(screen.getByRole("button", { name: "Expense" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByLabelText("Amount")).toHaveFocus();
    expect(form()).toHaveFormValues({
      type: "expense",
      account_id: "account-bank",
      category_id: "category-food",
      date: localDateKey(),
    });
    expect(save()).toBeEnabled();
  });

  it.each([
    ["account-cash", "account-cash"],
    ["account-gone", "account-bank"],
  ])("starts on the account it was opened for (%s)", (asked, chosen) => {
    const { form } = renderForm({ initialAccountId: asked });

    expect(form()).toHaveFormValues({ account_id: chosen });
  });

  it.each(["Expense", "Income", "Transfer"])(
    "moves to a second screen on Next without saving (%s)",
    async (type) => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("max-width"),
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const user = userEvent.setup();
      renderForm();
      await user.click(screen.getByRole("button", { name: type }));
      await user.type(screen.getByLabelText("Amount"), "321");
      const next = screen.getByRole("button", { name: "Next" });

      await user.click(next);

      // A new button, not Next turned into Save under the same click.
      expect(save()).not.toBe(next);
      expect(next).not.toBeInTheDocument();
      expect(actionStateMock.formAction).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    },
  );

  it("edits on two screens too where the form would not fit", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = userEvent.setup();
    renderForm({ transaction: transactionsFixture[0]! });

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(save()).toHaveTextContent("Update transaction");
    expect(actionStateMock.formAction).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("shows the amount on the save button and sends the entry", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Amount"), "250");
    expect(save()).toHaveTextContent("Save expense · ₹250");

    await user.selectOptions(
      screen.getByLabelText("Paid from"),
      "account-cash",
    );
    await user.type(screen.getByLabelText("Merchant"), "Chai");
    await user.click(save());
    await user.click(save());

    // A second tap right away adds nothing.
    expect(actionStateMock.formAction).toHaveBeenCalledTimes(1);
    const sent = actionStateMock.formAction.mock.calls[0]![0] as FormData;
    expect(Object.fromEntries(sent)).toMatchObject({
      type: "expense",
      amount: "250",
      account_id: "account-cash",
      category_id: "category-food",
      merchant_name: "Chai",
    });
  });

  it("switches to income with its own categories, Salary preselected", async () => {
    const user = userEvent.setup();
    const { form } = renderForm();

    await user.click(screen.getByRole("button", { name: "Income" }));

    const group = screen.getByRole("group", { name: "Category" });
    expect(within(group).queryByRole("radio", { name: /Food/ })).toBeNull();
    expect(within(group).getByRole("radio", { name: "None" })).toBeVisible();
    expect(form()).toHaveFormValues({
      type: "income",
      category_id: "category-salary",
    });
  });

  it("moves money between two accounts without a category", async () => {
    const user = userEvent.setup();
    const { form } = renderForm();

    await user.click(screen.getByRole("button", { name: "Transfer" }));

    expect(screen.queryByRole("group", { name: "Category" })).toBeNull();
    expect(screen.queryByLabelText("Merchant")).toBeNull();
    expect(screen.getByLabelText("From")).toBeVisible();
    expect(form()).toHaveFormValues({
      type: "transfer",
      account_id: "account-bank",
      to_account_id: "account-cash",
    });

    // Picking the destination as the source moves the destination along.
    await user.selectOptions(screen.getByLabelText("From"), "account-cash");
    expect(form()).toHaveFormValues({ to_account_id: "account-bank" });

    await user.type(screen.getByLabelText("Amount"), "500");
    await user.click(save());

    const sent = actionStateMock.formAction.mock.calls[0]![0] as FormData;
    expect(Object.fromEntries(sent)).toMatchObject({
      type: "transfer",
      account_id: "account-cash",
      to_account_id: "account-bank",
    });
  });

  it("asks for a second account before a transfer", () => {
    renderForm({
      accounts: [accountsFixture[0]!],
      initialType: "transfer",
    });

    expect(screen.getByText(/Add a second account/)).toBeVisible();
    expect(save()).toBeDisabled();
  });

  it("keeps note, project and goal under More options", async () => {
    const user = userEvent.setup();
    const { form } = renderForm({ goals, projects });

    expect(screen.getByLabelText("Project")).not.toBeVisible();
    await user.click(screen.getByText("More options"));
    await user.selectOptions(screen.getByLabelText("Project"), "project-1");
    await user.type(screen.getByLabelText("Note"), "Lunch");
    expect(form()).toHaveFormValues({
      project_id: "project-1",
      note: "Lunch",
    });

    await user.click(screen.getByRole("button", { name: "Income" }));

    expect(screen.queryByLabelText("Project")).toBeNull();
    expect(screen.getByLabelText("Savings goal")).toHaveValue("");
    expect(screen.getByRole("option", { name: "Emergency" })).toBeVisible();
  });

  const typed = (iso: string) => iso.split("-").reverse().join("-");

  it("starts on today and steps a day at a time", async () => {
    const user = userEvent.setup();
    renderForm();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const date = screen.getByLabelText("Date");

    expect(date).toHaveValue(typed(localDateKey()));
    await user.click(screen.getByRole("button", { name: "Previous day" }));
    expect(date).toHaveValue(typed(localDateKey(yesterday)));
    await user.click(screen.getByRole("button", { name: "Next day" }));
    expect(date).toHaveValue(typed(localDateKey()));

    // A half-typed date steps from today.
    await user.clear(date);
    await user.type(date, "1");
    await user.click(screen.getByRole("button", { name: "Previous day" }));
    expect(date).toHaveValue(typed(localDateKey(yesterday)));
  });

  it("types with the number pad, and hides it for text fields", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByTestId("keypad-btn-7"));
    await user.click(screen.getByRole("button", { name: "Delete last digit" }));
    await user.click(screen.getByTestId("keypad-btn-5"));
    expect(screen.getByLabelText("Amount")).toHaveValue("5");

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByTestId("keypad-btn-5")).toBeNull();

    await user.click(screen.getByTitle("Show numeric keypad"));
    await user.click(screen.getByLabelText("Merchant"));
    expect(screen.queryByTestId("keypad-btn-5")).toBeNull();
  });

  it("shows the saved values when editing", () => {
    const { form } = renderForm({ transaction: transactionsFixture[0]! });

    expect(screen.getByLabelText("Amount")).toHaveValue("450");
    expect(screen.getByLabelText("Merchant")).toHaveValue("Swiggy");
    expect(screen.getByLabelText("Note")).toBeVisible();
    expect(form()).toHaveFormValues({
      account_id: "account-bank",
      category_id: "category-food",
    });
    expect(save()).toHaveTextContent("Update transaction");
    // Editing starts without the number pad in the way.
    expect(screen.queryByTestId("keypad-btn-done")).toBeNull();
  });

  it("fixes the amount of a loan or debt entry and picks no category", () => {
    const { form } = renderForm({
      transaction: {
        ...transactionsFixture[0]!,
        category_id: null,
        debt_event_id: "event-1",
        type: "income",
      },
    });

    expect(screen.getByLabelText("Amount")).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Expense" })).toBeDisabled();
    expect(screen.getByText(/belongs to a loan or debt/i)).toBeVisible();
    expect(form()).toHaveFormValues({ category_id: "" });
  });

  it("keeps the offline queued status visible for a pending edit", () => {
    renderForm({
      transaction: { ...transactionsFixture[0]!, syncPending: true },
    });

    expect(
      screen.getByText("Saved offline. It will sync when you're back online."),
    ).toBeVisible();
  });

  it("shows field errors and status messages", () => {
    resetActionState({
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: {
        amount: "Enter an amount greater than 0.",
        account_id: "Choose an account.",
      },
    });
    renderForm();

    expect(screen.getByText("Check the highlighted fields.")).toBeVisible();
    expect(screen.getByText("Enter an amount greater than 0.")).toBeVisible();
    expect(screen.getByText("Choose an account.")).toBeVisible();
  });

  it("disables saving while it runs or without an account", () => {
    actionStateMock.pending = true;
    renderForm();
    expect(screen.getByRole("button", { name: /^saving/i })).toBeDisabled();

    actionStateMock.pending = false;
    renderForm({ accounts: [], categories: [] });
    expect(
      screen.getAllByRole("button", { name: /^save/i }).at(-1),
    ).toBeDisabled();
  });

  it("clears the amount for the next entry after a save", async () => {
    const user = userEvent.setup();
    const { rerender } = renderForm();
    await user.type(screen.getByLabelText("Amount"), "90");

    actionStateMock.state = { ok: true, message: "Saved." };
    rerender(
      <TransactionFormContainer
        accounts={accountsFixture}
        categories={categoriesFixture}
      />,
    );

    expect(screen.getByLabelText("Amount")).toHaveValue("");
  });
});
