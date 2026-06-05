import type { BillingCycle, Subscription, SubscriptionStatus } from "./types";

export function getSubscriptionStatus(
  subscription: Pick<Subscription, "is_active">,
): SubscriptionStatus {
  return subscription.is_active ? "active" : "paused";
}

export function getNextRenewalDate(dateKey: string, cycle: BillingCycle) {
  const [year = 0, month = 1, day = 1] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (cycle === "weekly") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else if (cycle === "monthly") {
    date.setUTCMonth(date.getUTCMonth() + 1);
  } else if (cycle === "quarterly") {
    date.setUTCMonth(date.getUTCMonth() + 3);
  } else {
    date.setUTCFullYear(date.getUTCFullYear() + 1);
  }

  return date.toISOString().slice(0, 10);
}
