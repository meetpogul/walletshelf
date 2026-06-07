import { describe, expect, it } from "vitest";

import {
  advanceSchedulerDueDate,
  isScheduledEventOverdue,
  nextRuleStateAfterEvent,
  notificationCopyForRule,
  notificationTypeForRule,
  overdueNotificationCopy,
  resolveScheduledEventAmount,
  scheduledEventIdempotencyKey,
} from "../schedule";

import type { SchedulerRule } from "../types";

const baseRule: SchedulerRule = {
  account_id: "account-1",
  amount: 1200,
  amount_type: "fixed",
  category_id: "category-1",
  custom_interval_days: null,
  end_date: null,
  frequency: "monthly",
  id: "rule-1",
  is_active: true,
  ledger_action: "manual_approval",
  linked_entity_id: null,
  linked_entity_type: null,
  name: "Internet",
  next_due_date: "2026-06-05",
  note: null,
  notification_message: null,
  schedule_kind: "standard",
  transaction_type: "expense",
  user_id: "user-1",
};

describe("scheduler schedule domain", () => {
  it("builds deterministic event idempotency keys", () => {
    expect(scheduledEventIdempotencyKey("rule-1", "2026-06-05")).toBe(
      "rule-1::2026-06-05",
    );
  });

  it("advances custom schedules by interval days", () => {
    expect(
      advanceSchedulerDueDate(
        { custom_interval_days: 10, frequency: "custom" },
        "2026-06-05",
      ),
    ).toBe("2026-06-15");
  });

  it("rejects custom schedules without a positive interval", () => {
    expect(() =>
      advanceSchedulerDueDate(
        { custom_interval_days: null, frequency: "custom" },
        "2026-06-05",
      ),
    ).toThrow("Custom schedules need a positive interval.");
  });

  it("resolves fixed, variable, and notification-only amounts", () => {
    expect(resolveScheduledEventAmount(baseRule, null)).toBe(1200);
    expect(
      resolveScheduledEventAmount(
        { ...baseRule, amount: null, amount_type: "variable" },
        875,
      ),
    ).toBe(875);
    expect(
      resolveScheduledEventAmount({ ...baseRule, ledger_action: "none" }, null),
    ).toBeNull();
  });

  it("requires an explicit amount for variable ledger events", () => {
    expect(() =>
      resolveScheduledEventAmount(
        { ...baseRule, amount: null, amount_type: "variable" },
        null,
      ),
    ).toThrow("Enter an amount greater than 0");
    expect(() =>
      resolveScheduledEventAmount(
        { ...baseRule, amount: 0, amount_type: "fixed" },
        null,
      ),
    ).toThrow("Fixed scheduled events need a positive rule amount.");
  });

  it("marks only pending past events as overdue", () => {
    expect(
      isScheduledEventOverdue(
        { due_date: "2026-06-05", status: "pending" },
        "2026-06-06",
      ),
    ).toBe(true);
    expect(
      isScheduledEventOverdue(
        { due_date: "2026-06-05", status: "confirmed" },
        "2026-06-06",
      ),
    ).toBe(false);
    expect(
      isScheduledEventOverdue(
        { due_date: "2026-06-06", status: "pending" },
        "2026-06-06",
      ),
    ).toBe(false);
  });

  it("chooses module-specific notification copy", () => {
    expect(
      notificationTypeForRule({ ...baseRule, schedule_kind: "loan" }),
    ).toBe("loan_emi");
    expect(
      notificationCopyForRule(
        { ...baseRule, name: "Netflix", schedule_kind: "subscription" },
        "2026-06-05",
      ),
    ).toMatchObject({
      title: "Netflix renews soon",
      type: "subscription_renewal",
    });
    expect(
      notificationTypeForRule({ ...baseRule, schedule_kind: "debt" }),
    ).toBe("debt_repayment");
    expect(
      notificationTypeForRule({
        ...baseRule,
        ledger_action: "none",
        schedule_kind: "standard",
      }),
    ).toBe("info");
    expect(notificationTypeForRule(baseRule)).toBe("recurring_bill");
    expect(
      notificationCopyForRule(
        {
          ...baseRule,
          ledger_action: "auto_post",
          notification_message: null,
        },
        "2026-06-05",
      ).body,
    ).toContain("posted automatically");
    expect(
      notificationCopyForRule(
        {
          ...baseRule,
          notification_message: "Custom reminder",
        },
        "2026-06-05",
      ).body,
    ).toBe("Custom reminder");
    expect(
      notificationCopyForRule(
        {
          ...baseRule,
          ledger_action: "none",
          schedule_kind: "notification_only",
        },
        "2026-06-05",
      ).body,
    ).toContain("scheduled for 2026-06-05");
  });

  it("uses entered subscription amounts and advances rule state", () => {
    expect(
      resolveScheduledEventAmount(
        { ...baseRule, schedule_kind: "subscription" },
        1499,
      ),
    ).toBe(1499);
    expect(
      nextRuleStateAfterEvent(
        {
          custom_interval_days: null,
          end_date: "2026-06-30",
          frequency: "monthly",
        },
        "2026-06-05",
      ),
    ).toEqual({
      isActive: false,
      nextDueDate: "2026-07-05",
    });
    expect(
      advanceSchedulerDueDate(
        { custom_interval_days: null, frequency: "weekly" },
        "2026-06-05",
      ),
    ).toBe("2026-06-12");
  });

  it("returns recurring_bill for standard manual-approval rules", () => {
    expect(
      notificationTypeForRule({
        ...baseRule,
        schedule_kind: "standard",
        ledger_action: "manual_approval",
      }),
    ).toBe("recurring_bill");
  });

  it("uses 'is due' title for recurring bill notifications", () => {
    const copy = notificationCopyForRule(
      { ...baseRule, schedule_kind: "standard" },
      "2026-06-05",
    );
    expect(copy.title).toBe("Internet is due");
    expect(copy.type).toBe("recurring_bill");
  });

  it("uses 'EMI due' title for loan notifications", () => {
    const copy = notificationCopyForRule(
      { ...baseRule, name: "Car Loan", schedule_kind: "loan" },
      "2026-06-05",
    );
    expect(copy.title).toBe("Car Loan EMI due");
    expect(copy.type).toBe("loan_emi");
  });

  it("uses 'repayment due' title for debt notifications", () => {
    const copy = notificationCopyForRule(
      { ...baseRule, name: "Alice", schedule_kind: "debt" },
      "2026-06-05",
    );
    expect(copy.title).toBe("Alice repayment due");
    expect(copy.type).toBe("debt_repayment");
  });

  it("builds overdue copy for each finance module", () => {
    expect(overdueNotificationCopy(baseRule, "2026-06-05")).toEqual({
      body: "Internet of ₹1,200.00 from 2026-06-05 still needs your attention.",
      title: "Overdue - Internet",
    });
    expect(
      overdueNotificationCopy(
        { ...baseRule, name: "Mortgage", schedule_kind: "loan" },
        "2026-06-05",
      ).title,
    ).toBe("Overdue - Mortgage EMI");
    expect(
      overdueNotificationCopy(
        { ...baseRule, name: "Friend", schedule_kind: "debt" },
        "2026-06-05",
      ).title,
    ).toBe("Overdue - Friend repayment");
    expect(
      overdueNotificationCopy(
        {
          ...baseRule,
          amount: null,
          name: "Streaming",
          schedule_kind: "subscription",
        },
        "2026-06-05",
      ),
    ).toMatchObject({
      body: "Streaming renewal from 2026-06-05 still needs your attention.",
      title: "Overdue - Streaming renewal",
    });
  });
});
