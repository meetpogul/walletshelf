import type { RecurringFrequency, RecurringRule } from "./types";

const dayMs = 24 * 60 * 60 * 1000;

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function dateFromKey(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * dayMs);
}

function addMonthsClamped(date: Date, monthsToAdd: number, anchorDay: number) {
  const targetMonth = date.getUTCMonth() + monthsToAdd;
  const targetStart = new Date(Date.UTC(date.getUTCFullYear(), targetMonth, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetStart.getUTCFullYear(), targetStart.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const targetDay = Math.min(anchorDay, lastDayOfTargetMonth);

  return new Date(
    Date.UTC(
      targetStart.getUTCFullYear(),
      targetStart.getUTCMonth(),
      targetDay,
    ),
  );
}

// anchorDay is the day of the month the bill belongs to. Without it, a bill due
// on the 31st would stay on the 28th after February.
export function advanceRecurringDueDate(
  dueDate: string,
  frequency: RecurringFrequency,
  anchorDay?: number | null,
) {
  const date = dateFromKey(dueDate);
  const day = anchorDay || date.getUTCDate();

  if (frequency === "custom") {
    throw new Error("Custom schedules must provide an interval.");
  }

  if (frequency === "daily") {
    return dateKey(addDays(date, 1));
  }

  if (frequency === "weekly") {
    return dateKey(addDays(date, 7));
  }

  if (frequency === "biweekly") {
    return dateKey(addDays(date, 14));
  }

  if (frequency === "monthly") {
    return dateKey(addMonthsClamped(date, 1, day));
  }

  if (frequency === "quarterly") {
    return dateKey(addMonthsClamped(date, 3, day));
  }

  return dateKey(addMonthsClamped(date, 12, day));
}

export function isRecurringRuleDue(
  rule: Pick<RecurringRule, "is_active" | "next_due_date">,
  todayKey = dateKey(new Date()),
) {
  return rule.is_active && rule.next_due_date <= todayKey;
}

export function isRecurringRuleActiveAfterAdvance(
  nextDueDate: string,
  endDate: string | null,
) {
  return !endDate || nextDueDate <= endDate;
}
