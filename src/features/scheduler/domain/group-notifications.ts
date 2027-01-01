import { formatDate } from "@/features/transactions/domain/format";

import type { Notification } from "./types";

export type NotificationGroup = {
  // The one shown for the group: the latest due date.
  notification: Notification;
  // What "mark read" covers. Empty once everything here has been read.
  unreadIds: string[];
  count: number;
  firstDue?: string;
  lastDue?: string;
};

const dueDate = (notification: Notification) =>
  notification.body.match(/\d{4}-\d{2}-\d{2}/)?.[0];

// A bill with no loan behind it is told apart by its name.
const overdueKey = (notification: Notification) =>
  `overdue:${notification.related_entity_id ?? notification.title}`;

const dueDateKey = (notification: Notification) =>
  notification.scheduled_event_id ?? notification.id;

// A loan or bill left unpaid for months has reminders for every due date, so
// everything about its overdue dates is shown as one line. That includes the
// earlier "due" reminder of a date that has since become overdue. Paying a due
// date marks its reminders read, which leaves the unread ones as what is owed.
export function groupOverdue(
  notifications: Notification[],
): NotificationGroup[] {
  const overdueDates = new Map(
    notifications
      .filter((n) => n.type === "overdue" && n.scheduled_event_id)
      .map((n) => [n.scheduled_event_id, overdueKey(n)]),
  );
  const groups = new Map<string, Notification[]>();

  for (const notification of notifications) {
    const key =
      notification.type === "overdue"
        ? overdueKey(notification)
        : (overdueDates.get(notification.scheduled_event_id) ??
          notification.id);
    groups.set(key, [...(groups.get(key) ?? []), notification]);
  }

  return [...groups.values()].map((members) => {
    const unread = members.filter((member) => !member.is_read);
    const counted = unread.length > 0 ? unread : members;
    // The line reads as the overdue reminder, the latest due date first.
    const shown = [...members].sort(
      (a, b) =>
        Number(b.type === "overdue") - Number(a.type === "overdue") ||
        Number(a.is_read) - Number(b.is_read) ||
        (dueDate(b) ?? "").localeCompare(dueDate(a) ?? ""),
    )[0]!;
    const dates = counted
      .map(dueDate)
      .filter((date) => date !== undefined)
      .sort();

    return {
      notification: shown,
      unreadIds: unread.map((member) => member.id),
      count: new Set(counted.map(dueDateKey)).size,
      firstDue: dates[0],
      lastDue: dates.at(-1),
    };
  });
}

export function groupSummary({
  count,
  unreadIds,
  firstDue,
  lastDue,
}: NotificationGroup) {
  const range =
    firstDue && lastDue
      ? ` from ${formatDate(firstDue)} to ${formatDate(lastDue)}`
      : "";

  return unreadIds.length > 0
    ? `${count} due dates${range} still need your attention.`
    : `${count} reminders for due dates${range}.`;
}
