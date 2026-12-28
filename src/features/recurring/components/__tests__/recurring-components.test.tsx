import { useFormSteps } from "@/components/ui/form-steps";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { RecurringRule } from "../../domain/types";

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

import { RecurringRuleFormContainer } from "../recurring-rule-form";
import { RecurringRuleList } from "../recurring-rule-list";
import { ScheduleAdvancedOptions } from "../schedule-advanced-options";
import type { RecurringRuleFormValues } from "@/features/recurring/domain/recurring.schema";

const accounts: Account[] = [
  {
    balance: 10000,
    color: null,
    created_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
    icon: null,
    id: "bank",
    is_active: true,
    is_default: true,
    name: "Bank",
    type: "bank",
    updated_at: "2026-05-01T00:00:00.000Z",
    user_id: "user-1",
  },
];

const categories: Category[] = [
  {
    color: null,
    created_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
    icon: "HR",
    id: "rent",
    is_default: true,
    name: "Housing & Rent",
    type: "expense",
    user_id: null,
  },
  {
    color: null,
    created_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
    icon: null,
    id: "salary",
    is_default: true,
    name: "Salary",
    type: "income",
    user_id: null,
  },
];

const rule: RecurringRule = {
  account_id: "bank",
  accounts: { id: "bank", name: "Bank", type: "bank" },
  amount: 25000,
  amount_type: "fixed",
  categories: {
    color: null,
    icon: "HR",
    id: "rent",
    name: "Housing & Rent",
    type: "expense",
  },
  category_id: "rent",
  created_at: "2026-05-01T00:00:00.000Z",
  custom_interval_days: null,
  end_date: null,
  frequency: "monthly",
  id: "rule-rent",
  is_active: true,
  ledger_action: "manual_approval",
  name: "Rent",
  next_due_date: "2026-06-01",
  note: "Rent",
  notification_message: null,
  schedule_kind: "standard",
  start_date: "2026-05-01",
  type: "expense",
  updated_at: "2026-05-01T00:00:00.000Z",
  user_id: "user-1",
};

describe("finance schedule components", () => {
  beforeEach(() => {
    resetActionState();
    window.sessionStorage.clear();
  });

  it("renders the empty schedule state", () => {
    render(<RecurringRuleList rules={[]} />);
    expect(screen.getByText("No schedules yet")).toBeVisible();
  });

  it("renders due schedule details and only edit/pause controls", () => {
    render(<RecurringRuleList rules={[rule]} todayKey="2026-06-01" />);

    expect(screen.getByText("Rent")).toBeVisible();
    expect(screen.getByText("Monthly")).toBeVisible();
    expect(screen.getByText("Due")).toBeVisible();
    expect(screen.getByLabelText("Edit schedule")).toBeVisible();
    expect(screen.getByLabelText("Pause schedule")).toBeVisible();
    expect(screen.queryByLabelText(/run due/i)).not.toBeInTheDocument();
  });

  it("renders paused, reminder, fallback, and income schedule states", () => {
    render(
      <RecurringRuleList
        rules={[
          { ...rule, id: "paused", is_active: false },
          {
            ...rule,
            account_id: null,
            accounts: null,
            amount: null,
            category_id: null,
            categories: null,
            id: "reminder",
            name: undefined,
            note: null,
            schedule_kind: "notification_only",
          },
          { ...rule, id: "income", type: "income" },
        ]}
      />,
    );

    expect(screen.getByText("Paused")).toBeVisible();
    expect(screen.getByText("Reminder")).toBeVisible();
    expect(screen.getByText("Scheduled item")).toBeVisible();
    expect(screen.getByText("No ledger account")).toBeVisible();
    expect(screen.getByText("+₹25,000")).toBeVisible();
  });

  it("renders money schedule defaults", () => {
    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Amount (INR)")).toHaveValue("");
    expect(screen.getByLabelText("Account")).toHaveValue("bank");
    expect(screen.getByLabelText("Category")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save schedule" })).toBeEnabled();
  });

  it("renders edit values and pending validation state", () => {
    resetActionState({
      fieldErrors: {
        next_due_date: "Next date must be on or after the start date.",
      },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;

    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
        rule={rule}
      />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("Rent");
    expect(screen.getByLabelText("Amount (INR)")).toHaveValue("25000");
    expect(
      screen.getByText("Next date must be on or after the start date."),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  });

  it("switches transaction type and filters categories", async () => {
    const user = userEvent.setup();
    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Category"), "rent");
    await user.click(screen.getByRole("button", { name: /income/i }));

    expect(screen.getByLabelText("Category")).toHaveValue("");
    expect(screen.getByRole("option", { name: "Salary" })).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Housing & Rent" }),
    ).not.toBeInTheDocument();
  });

  it("supports reminder-only schedules without ledger fields", async () => {
    const user = userEvent.setup();
    render(
      <RecurringRuleFormContainer accounts={[]} categories={categories} />,
    );

    await user.click(screen.getByRole("button", { name: "Reminder only" }));

    expect(screen.getByLabelText("Notification message")).toBeVisible();
    expect(screen.queryByLabelText("Account")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Amount (INR)")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save schedule" })).toBeEnabled();
  });

  it("supports variable and custom schedules", async () => {
    const user = userEvent.setup();
    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Amount"), "variable");
    expect(screen.queryByLabelText("Amount (INR)")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Post automatically" }),
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Frequency"), "custom");
    expect(screen.getByLabelText("Repeat every (days)")).toBeVisible();
  });

  it("disables money schedules when no account exists", () => {
    render(<RecurringRuleFormContainer accounts={[]} categories={[]} />);
    expect(screen.getByLabelText("Account")).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Save schedule" }),
    ).toBeDisabled();
  });

  it("submits form data when save button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );

    await user.type(screen.getByLabelText("Name"), "Test schedule");
    await user.type(screen.getByLabelText("Amount (INR)"), "500");
    await user.click(screen.getByRole("button", { name: "Save schedule" }));

    expect(actionStateMock.formAction).toHaveBeenCalled();
  });

  it("renders ScheduleAdvancedOptions standalone with categories", () => {
    function Standalone() {
      const { control, register } = useForm<RecurringRuleFormValues>();
      const steps = useFormSteps({
        fields: [[]],
        errors: [],
        validate: vi.fn(),
        stepped: false,
      });

      return (
        <ScheduleAdvancedOptions
          categories={categories}
          control={control}
          errors={{}}
          onOpenChange={vi.fn()}
          open={false}
          register={register}
          standard={true}
          state={{ fieldErrors: {}, message: "", ok: true }}
          steps={steps}
        />
      );
    }
    render(<Standalone />);
    expect(screen.getByText("Advanced options")).toBeVisible();
  });

  it("renders ScheduleAdvancedOptions with categories through form", () => {
    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );
    expect(screen.getByText("Advanced options")).toBeVisible();
  });

  it("shows server action status and field errors", () => {
    resetActionState({
      fieldErrors: { amount: "Amount must be positive." },
      message: "Check fields",
      ok: false,
    });

    render(
      <RecurringRuleFormContainer
        accounts={accounts}
        categories={categories}
      />,
    );

    expect(screen.getByText("Check fields")).toBeVisible();
    expect(screen.getByText("Amount must be positive.")).toBeVisible();
  });
});
