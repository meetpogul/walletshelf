import { indiaDateKey } from "@/shared/domain/india-date";
import {
  advanceRecurringDueDate,
  isRecurringRuleActiveAfterAdvance,
} from "@/features/recurring/domain/schedule";

import type {
  NotificationType,
  ScheduledEventStatus,
  SchedulerRule,
} from "./types";

const dayMs = 24 * 60 * 60 * 1000;

export function scheduledEventIdempotencyKey(ruleId: string, dueDate: string) {
  return `${ruleId}::${dueDate}`;
}

export function isScheduledEventOverdue(
  event: { due_date: string; status: ScheduledEventStatus },
  todayKey = indiaDateKey(),
) {
  return event.status === "pending" && event.due_date < todayKey;
}

export function resolveScheduledEventAmount(
  rule: Pick<
    SchedulerRule,
    "amount" | "amount_type" | "ledger_action" | "schedule_kind"
  >,
  actualAmount: number | null,
) {
  if (rule.ledger_action === "none") {
    return null;
  }

  if (
    rule.schedule_kind === "subscription" &&
    typeof actualAmount === "number" &&
    actualAmount > 0
  ) {
    return actualAmount;
  }

  if (rule.amount_type === "fixed") {
    if (typeof rule.amount !== "number" || rule.amount <= 0) {
      throw new Error("Fixed scheduled events need a positive rule amount.");
    }

    return rule.amount;
  }

  if (typeof actualAmount !== "number" || actualAmount <= 0) {
    throw new Error("Enter an amount greater than 0 to confirm this event.");
  }

  return actualAmount;
}

export function advanceSchedulerDueDate(
  rule: Pick<
    SchedulerRule,
    "frequency" | "custom_interval_days" | "anchor_day"
  >,
  dueDate: string,
) {
  if (rule.frequency === "custom") {
    if (!rule.custom_interval_days || rule.custom_interval_days <= 0) {
      throw new Error("Custom schedules need a positive interval.");
    }

    return dateKey(addDays(dateFromKey(dueDate), rule.custom_interval_days));
  }

  return advanceRecurringDueDate(dueDate, rule.frequency, rule.anchor_day);
}

export function nextRuleStateAfterEvent(
  rule: Pick<
    SchedulerRule,
    "end_date" | "frequency" | "custom_interval_days" | "anchor_day"
  >,
  dueDate: string,
) {
  const nextDueDate = advanceSchedulerDueDate(rule, dueDate);

  return {
    isActive: isRecurringRuleActiveAfterAdvance(nextDueDate, rule.end_date),
    nextDueDate,
  };
}

export function notificationTypeForRule(
  rule: Pick<SchedulerRule, "schedule_kind" | "ledger_action">,
): NotificationType {
  if (rule.schedule_kind === "loan") {
    return "loan_emi";
  }

  if (rule.schedule_kind === "debt") {
    return "debt_repayment";
  }

  if (rule.schedule_kind === "subscription") {
    return "subscription_renewal";
  }

  if (rule.ledger_action === "none") {
    return "info";
  }

  return "recurring_bill";
}

export function notificationCopyForRule(
  rule: Pick<
    SchedulerRule,
    "name" | "notification_message" | "schedule_kind" | "ledger_action"
  >,
  dueDate: string,
) {
  const type = notificationTypeForRule(rule);
  const body =
    rule.notification_message ??
    defaultNotificationBody(type, rule.name, dueDate, rule.ledger_action);

  return {
    body,
    title: defaultNotificationTitle(type, rule.name),
    type,
  };
}

export function overdueNotificationCopy(
  rule: Pick<SchedulerRule, "amount" | "name" | "schedule_kind">,
  dueDate: string,
) {
  const amount =
    typeof rule.amount === "number" && rule.amount > 0
      ? ` of ${new Intl.NumberFormat("en-IN", {
          currency: "INR",
          maximumFractionDigits: 2,
          style: "currency",
        }).format(rule.amount)}`
      : "";
  const subject =
    rule.schedule_kind === "loan"
      ? `${rule.name} EMI`
      : rule.schedule_kind === "subscription"
        ? `${rule.name} renewal`
        : rule.schedule_kind === "debt"
          ? `${rule.name} repayment`
          : rule.name;

  return {
    body: `${subject}${amount} from ${dueDate} still needs your attention.`,
    title: `Overdue - ${subject}`,
  };
}

function defaultNotificationTitle(type: NotificationType, name: string) {
  if (type === "loan_emi") return `${name} EMI due`;
  if (type === "debt_repayment") return `${name} repayment due`;
  if (type === "subscription_renewal") return `${name} renews soon`;
  if (type === "recurring_bill") return `${name} is due`;
  return name;
}

function defaultNotificationBody(
  type: NotificationType,
  name: string,
  dueDate: string,
  ledgerAction: SchedulerRule["ledger_action"],
) {
  if (type === "info") {
    return `${name} is scheduled for ${dueDate}.`;
  }

  if (ledgerAction === "auto_post") {
    return `${name} is scheduled for ${dueDate} and will be posted automatically.`;
  }

  return `${name} is scheduled for ${dueDate}. Confirm, skip, or reschedule when ready.`;
}

function dateFromKey(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * dayMs);
}
