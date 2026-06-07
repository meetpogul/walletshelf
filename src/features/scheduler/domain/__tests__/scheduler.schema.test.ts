import { describe, expect, it } from "vitest";

import {
  confirmScheduledEventSchema,
  registerDeviceTokenSchema,
  rescheduleScheduledEventSchema,
  scheduledEventIdSchema,
  skipScheduledEventSchema,
} from "../scheduler.schema";

describe("scheduler schemas", () => {
  it("normalizes confirmation form values", () => {
    expect(
      confirmScheduledEventSchema.parse({
        actualAmount: "1,250.50",
        applyPenalty: "on",
        id: " event-1 ",
        note: " Paid from salary ",
        postedDate: "2026-06-06",
      }),
    ).toEqual({
      actualAmount: 1250.5,
      applyPenalty: true,
      id: "event-1",
      note: "Paid from salary",
      postedDate: "2026-06-06",
    });

    expect(
      confirmScheduledEventSchema.parse({
        actualAmount: 500,
        applyPenalty: true,
        id: "event-2",
        note: 42,
        postedDate: "2026-06-07",
      }),
    ).toMatchObject({
      actualAmount: 500,
      applyPenalty: true,
      note: null,
    });
  });

  it("normalizes optional values and checkbox variants", () => {
    expect(
      confirmScheduledEventSchema.parse({
        actualAmount: " ",
        applyPenalty: "true",
        id: "event-1",
        note: " ",
        postedDate: "2026-06-06",
      }),
    ).toMatchObject({
      actualAmount: null,
      applyPenalty: true,
      note: null,
    });
    expect(
      confirmScheduledEventSchema.parse({
        actualAmount: null,
        applyPenalty: "false",
        id: "event-1",
        note: null,
        postedDate: "2026-06-06",
      }).applyPenalty,
    ).toBe(false);
  });

  it("rejects invalid identifiers, amounts, and dates", () => {
    expect(scheduledEventIdSchema.safeParse({ id: 42 }).success).toBe(false);
    expect(
      confirmScheduledEventSchema.safeParse({
        actualAmount: "-1",
        applyPenalty: false,
        id: "",
        note: null,
        postedDate: "not-a-date",
      }).success,
    ).toBe(false);
  });

  it("parses skip and reschedule commands", () => {
    expect(
      skipScheduledEventSchema.parse({ id: "event-1", note: undefined }),
    ).toEqual({
      id: "event-1",
      note: null,
    });
    expect(
      rescheduleScheduledEventSchema.parse({
        id: " event-1 ",
        newDueDate: "2026-06-15",
        note: " Later ",
      }),
    ).toEqual({
      id: "event-1",
      newDueDate: "2026-06-15",
      note: "Later",
    });
  });

  it("validates device registration data", () => {
    expect(
      registerDeviceTokenSchema.parse({
        deviceName: " Pixel 9 ",
        deviceType: "android",
        fcmToken: " token-1 ",
      }),
    ).toEqual({
      deviceName: "Pixel 9",
      deviceType: "android",
      fcmToken: "token-1",
    });
    expect(
      registerDeviceTokenSchema.safeParse({
        deviceName: "",
        deviceType: "desktop",
        fcmToken: "",
      }).success,
    ).toBe(false);
  });
});
