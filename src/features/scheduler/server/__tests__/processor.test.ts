import { describe, expect, it, vi } from "vitest";

import { processFinanceSchedules } from "../processor";

const calls: string[] = [];

vi.mock("../queries", () => ({
  getDueAutoPostEvents: vi.fn(async () => {
    calls.push("post");
    return [];
  }),
  getDueSchedulerRules: vi.fn(async () => {
    calls.push("list");
    return [];
  }),
  getScheduledEvents: vi.fn(async () => {
    calls.push("overdue");
    return [];
  }),
}));

describe("processFinanceSchedules", () => {
  it("posts what it can before calling anything overdue", async () => {
    await processFinanceSchedules({} as never, "2026-12-31");

    expect(calls).toEqual(["list", "post", "overdue"]);
  });
});
