import { describe, expect, it } from "vitest";

import { groupOverdue, groupSummary } from "../group-notifications";

import type { Notification } from "../types";

const note = (
  id: string,
  due: string,
  values: Partial<Notification> = {},
): Notification =>
  ({
    id,
    type: "overdue",
    title: "Overdue - Car EMI",
    body: `Car EMI of ₹500.00 from ${due} still needs your attention.`,
    related_entity_id: "loan-1",
    is_read: false,
    ...values,
  }) as Notification;

describe("groupOverdue", () => {
  it("shows one reminder for a loan, with how many and since when", () => {
    const [group, ...others] = groupOverdue([
      note("b", "2026-03-05"),
      note("c", "2026-04-05"),
      note("a", "2026-02-05"),
    ]);

    expect(others).toHaveLength(0);
    expect(group!.notification.id).toBe("c");
    expect(group!.unreadIds).toEqual(["b", "c", "a"]);
    expect(groupSummary(group!)).toBe(
      "3 due dates from 05 Feb 2026 to 05 Apr 2026 still need your attention.",
    );
  });

  it("counts only what is unread while anything is", () => {
    const [group] = groupOverdue([
      note("paid", "2026-02-05", { is_read: true }),
      note("owed", "2026-03-05"),
    ]);

    expect(group).toMatchObject({ count: 1, unreadIds: ["owed"] });
  });

  it("keeps one line for a loan that is all read", () => {
    const [group, ...others] = groupOverdue([
      note("a", "2026-02-05", { is_read: true }),
      note("b", "2026-03-05", { is_read: true }),
    ]);

    expect(others).toHaveLength(0);
    expect(group!.unreadIds).toEqual([]);
    expect(groupSummary(group!)).toBe(
      "2 reminders for due dates from 05 Feb 2026 to 05 Mar 2026.",
    );
  });

  it("keeps different loans, bills and other reminders apart", () => {
    const bill = { related_entity_id: null, title: "Overdue - Rent" };
    const groups = groupOverdue([
      note("car", "2026-02-05"),
      note("home", "2026-02-05", { related_entity_id: "loan-2" }),
      note("rent-1", "2026-02-01", bill),
      note("rent-2", "2026-03-01", bill),
      note("water", "2026-02-01", { ...bill, title: "Overdue - Water" }),
      note("due-1", "2026-02-05", { type: "loan_emi" }),
      note("due-2", "2026-03-05", { type: "loan_emi" }),
    ]);

    expect(groups.map((group) => group.count)).toEqual([1, 1, 2, 1, 1, 1]);
  });

  it("folds in the earlier reminder of a date that became overdue", () => {
    const feb = { scheduled_event_id: "event-feb" };
    const [group, upcoming] = groupOverdue([
      note("due-feb", "2026-02-05", { ...feb, type: "loan_emi" }),
      note("late-feb", "2026-02-05", feb),
      note("due-may", "2026-05-05", {
        scheduled_event_id: "event-may",
        type: "loan_emi",
      }),
    ]);

    expect(group).toMatchObject({
      count: 1,
      unreadIds: ["due-feb", "late-feb"],
    });
    expect(group!.notification.id).toBe("late-feb");
    expect(upcoming!.notification.id).toBe("due-may");
  });

  it("copes with a message that names no date", () => {
    const [group] = groupOverdue([
      note("a", "", { body: "Pay the rent." }),
      note("b", "", { body: "Pay the rent." }),
    ]);

    expect(groupSummary(group!)).toBe("2 due dates still need your attention.");
  });
});
