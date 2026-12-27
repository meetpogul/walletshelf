import { describe, expect, it } from "vitest";

import { periodOf, periodRange } from "../periods";

// A Sunday, the awkward end of a week that starts on Monday.
const today = new Date(2026, 2, 1);

describe("date periods", () => {
  it("works out each ready-made range", () => {
    expect(periodRange("today", today)).toEqual({
      from: "2026-03-01",
      to: "2026-03-01",
    });
    expect(periodRange("week", today)).toEqual({
      from: "2026-02-23",
      to: "2026-03-01",
    });
    expect(periodRange("month", today)).toEqual({
      from: "2026-03-01",
      to: "2026-03-31",
    });
    expect(periodRange("last-month", today)).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });

  it("names the range two dates make", () => {
    expect(periodOf(undefined, undefined, today)).toBe("all");
    expect(periodOf("2026-02-01", "2026-02-28", today)).toBe("last-month");
    expect(periodOf("2026-02-01", undefined, today)).toBe("custom");
  });
});
