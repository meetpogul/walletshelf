import { describe, expect, it } from "vitest";

import { notificationHref, readableBody, sentOn } from "../notification-text";

import type { Notification } from "../types";

const to = (type: string | null, id: string | null = "x") =>
  notificationHref({
    related_entity_id: id,
    related_entity_type: type,
  } as Notification);

describe("notification text", () => {
  it("writes dates and money the way the app does", () => {
    expect(readableBody("Rent of INR 500 from 2026-05-01 is due.")).toBe(
      "Rent of ₹500 from 01 May 2026 is due.",
    );
    expect(sentOn("2026-05-07T10:00:00.000Z")).toBe("07 May 2026");
  });

  it("opens the item the message is about", () => {
    expect(to("loan")).toBe("/advanced-finance/loans/x");
    expect(to("loan", null)).toBe("/advanced-finance?section=schedules");
    expect(to("debt")).toBe("/advanced-finance?section=debts");
    expect(to("subscription")).toBe("/advanced-finance?section=subscriptions");
    expect(to("recurring_rule")).toBe("/advanced-finance?section=schedules");
  });
});
