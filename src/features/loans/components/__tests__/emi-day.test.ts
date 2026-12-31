import { describe, expect, it } from "vitest";

import { emiDay } from "../loan-form-defaults";

describe("emiDay", () => {
  it("takes the day of the next EMI date", () => {
    expect(emiDay("2026-05-07")).toBe(7);
    expect(emiDay(undefined)).toBe(1);
    expect(emiDay("invalid")).toBe(1);
  });

  it("keeps the 31st when a short month has cut the date", () => {
    expect(emiDay("2026-02-28", { emi_day: 31 })).toBe(31);
    expect(emiDay("2026-03-15", { emi_day: 31 })).toBe(15);
  });
});
