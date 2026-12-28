import { formatDate } from "@/features/transactions/domain/format";

import type { Notification } from "./types";

// Messages are written by the server with 2026-05-01 dates and "INR".
export function readableBody(body: string) {
  return body
    .replace(/\d{4}-\d{2}-\d{2}/g, (date) => formatDate(date))
    .replace(/INR\s+/g, "₹");
}

export function sentOn(createdAt: string) {
  return formatDate(createdAt.slice(0, 10));
}

export function notificationHref(notification: Notification) {
  const id = notification.related_entity_id;

  if (notification.related_entity_type === "loan" && id) {
    return `/advanced-finance/loans/${id}`;
  }
  if (notification.related_entity_type === "debt") {
    return "/advanced-finance?section=debts";
  }
  if (notification.related_entity_type === "subscription") {
    return "/advanced-finance?section=subscriptions";
  }

  return "/advanced-finance?section=schedules";
}
