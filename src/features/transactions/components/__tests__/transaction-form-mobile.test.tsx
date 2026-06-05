import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";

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

vi.mock("@/components/ui/combobox", () => ({
  Combobox: ({
    id,
    value,
    onChange,
    placeholder,
    items,
  }: {
    id: string;
    value: string;
    onChange: (val: string) => void;
    placeholder: string;
    items: { id: string; name: string }[];
  }) => (
    <div data-testid={`mock-combobox-${id}`} data-value={value}>
      <span>{placeholder}</span>
      <button
        type="button"
        onClick={() => {
          const targetId =
            items?.find((item) => item.id !== "")?.id ??
            items?.[0]?.id ??
            "mocked-select-value";
          onChange(targetId);
        }}
        data-testid={`mock-combobox-btn-${id}`}
      >
        Select {id}
      </button>
    </div>
  ),
}));

vi.mock("@/components/ui/keypad", () => ({
  evaluateExpression: (v: string) => v,
  Keypad: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (v: string) => void;
  }) => (
    <div data-testid="mock-keypad" data-value={value}>
      <button
        type="button"
        onClick={() => onChange("1234.56")}
        data-testid="mock-keypad-btn"
      >
        Keypad Input
      </button>
    </div>
  ),
}));

import { TransactionFormContainer } from "../transaction-form";
import { accountsFixture, categoriesFixture } from "./fixtures";

describe("TransactionFormContainer Mobile", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("interacts with mocked keypad and comboboxes in mobile mode", async () => {
    const user = userEvent.setup();
    render(
      <TransactionFormContainer
        accounts={accountsFixture}
        categories={categoriesFixture}
      />,
    );

    // Keypad click updates amount
    const keypadBtn = screen.getByTestId("mock-keypad-btn");
    await user.click(keypadBtn);
    expect(screen.getByLabelText("Amount")).toHaveValue("1234.56");

    // Combobox click updates account_id
    const accountBtn = screen.getByTestId(
      "mock-combobox-btn-mobile_account_id",
    );
    await user.click(accountBtn);
    expect(screen.getByLabelText("Account")).toHaveValue("account-cash");

    // Combobox click updates category_id
    const categoryBtn = screen.getByTestId(
      "mock-combobox-btn-mobile_category_id",
    );
    await user.click(categoryBtn);
    expect(screen.getByLabelText("Category")).toHaveValue("category-food");
  });

  it("interacts with goals and projects comboboxes", async () => {
    const user = userEvent.setup();
    render(
      <TransactionFormContainer
        accounts={accountsFixture}
        categories={categoriesFixture}
        goals={[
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
        ]}
        projects={[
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
        ]}
      />,
    );

    // Initial project combobox is rendered
    const projectBtn = screen.getByTestId(
      "mock-combobox-btn-mobile_project_id",
    );
    await user.click(projectBtn);
    expect(screen.getByLabelText("Project")).toHaveValue("project-1");

    // Switch to income mode
    await user.click(screen.getByRole("button", { name: "Income" }));

    // Goal combobox is rendered
    const goalBtn = screen.getByTestId(
      "mock-combobox-btn-mobile_savings_goal_id",
    );
    await user.click(goalBtn);
    expect(screen.getByLabelText("Savings goal")).toHaveValue("goal-1");
  });

  it("interacts with date pills and submits the form", async () => {
    const user = userEvent.setup();

    render(
      <TransactionFormContainer
        accounts={accountsFixture}
        categories={categoriesFixture}
      />,
    );

    // Click "Yesterday" date pill
    const yesterdayBtn = screen.getByRole("button", { name: "Yesterday" });
    await user.click(yesterdayBtn);
    const dateInput = screen.getByLabelText("Date") as HTMLInputElement;

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = yesterdayDate.toISOString().split("T")[0];
    expect(dateInput.value).toBe(yesterdayStr);

    // Click "Today" date pill
    const todayBtn = screen.getByRole("button", { name: "Today" });
    await user.click(todayBtn);
    const todayStr = new Date().toISOString().split("T")[0];
    expect(dateInput.value).toBe(todayStr);

    // Fill in required fields to submit successfully
    const amountInput = screen.getByLabelText("Amount");
    await user.clear(amountInput);
    await user.type(amountInput, "150");

    // Click submit button (Save transaction)
    const submitBtn = screen.getByRole("button", { name: "Save transaction" });
    await user.click(submitBtn);
  });
});
