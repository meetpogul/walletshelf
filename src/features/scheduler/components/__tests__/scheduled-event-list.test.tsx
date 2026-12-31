import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScheduledEventList } from "../scheduled-event-list";

import type { ScheduledEvent } from "../../domain/types";

const pendingEvent: ScheduledEvent = {
  action_note: null,
  actual_amount: null,
  created_at: "2026-06-01T00:00:00Z",
  due_date: "2026-06-05",
  id: "event-1",
  idempotency_key: "rule-1::2026-06-05",
  posted_date: null,
  recurring_rule_id: "rule-1",
  rescheduled_from: null,
  status: "pending",
  transaction_id: null,
  updated_at: "2026-06-01T00:00:00Z",
  user_id: "user-1",
};

describe("ScheduledEventList", () => {
  it("does not mention a late fee on an ordinary bill", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <ScheduledEventList events={[pendingEvent]} todayKey="2026-06-06" />,
    );

    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));

    expect(confirm).toHaveBeenCalled();
    expect(confirm.mock.calls[0][0]).not.toMatch(/late fee|penalty/i);
    confirm.mockRestore();
  });

  it("renders due event actions", () => {
    render(
      <ScheduledEventList events={[pendingEvent]} todayKey="2026-06-06" />,
    );

    expect(screen.getByText(/Due 05 Jun 2026/)).toBeVisible();
    expect(screen.getByText("Overdue")).toBeVisible();
    expect(screen.getByRole("button", { name: /confirm/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /skip/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /reschedule/i })).toBeVisible();
    expect(screen.getByLabelText("New due date")).toBeVisible();
  });

  it("offers the configured penalty for overdue loan payments", () => {
    render(
      <ScheduledEventList
        events={[
          {
            ...pendingEvent,
            loan_penalty: { amount: 500, type: "compounding" },
            rule: {
              account_id: "account-1",
              amount: 1000,
              amount_type: "fixed",
              category_id: null,
              ledger_action: "manual_approval",
              linked_entity_id: "loan-1",
              linked_entity_type: "loan",
              name: "Home loan",
              schedule_kind: "loan",
              transaction_type: "expense",
            },
            status: "overdue",
          },
        ]}
        todayKey="2026-06-06"
      />,
    );

    expect(
      screen.getByRole("checkbox", { name: /compound.*500.*principal/i }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Confirm payment" }),
    ).toBeVisible();
  });

  it("hides actions for completed events", () => {
    render(
      <ScheduledEventList
        events={[
          {
            ...pendingEvent,
            status: "confirmed",
            transaction_id: "transaction-1",
          },
        ]}
      />,
    );

    expect(screen.getByText("Confirmed")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /confirm/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Transaction posted")).toBeVisible();
  });
});
