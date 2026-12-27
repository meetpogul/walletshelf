import { describe, expect, it } from "vitest";

import { untouchedFields } from "../untouched-fields";

function form(entries: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.set(name, value);
  return data;
}

describe("untouchedFields", () => {
  it("names the fields sent as they were loaded", () => {
    const data = form({
      balance: "1,000.00",
      loaded_balance: "1000",
      next_emi_date: "2026-05-01",
      loaded_next_emi_date: "2026-05-01",
    });

    expect(untouchedFields(data, ["balance", "next_emi_date"])).toEqual([
      "balance",
      "next_emi_date",
    ]);
  });

  it("leaves out a changed field", () => {
    const data = form({ balance: "1500", loaded_balance: "1000" });

    expect(untouchedFields(data, ["balance"])).toEqual([]);
  });

  it("treats a cleared field as changed", () => {
    const data = form({ balance: "", loaded_balance: "0" });

    expect(untouchedFields(data, ["balance"])).toEqual([]);
  });

  it("writes everything for a form that sent no loaded values", () => {
    expect(untouchedFields(form({ balance: "5" }), ["balance"])).toEqual([]);
  });
});
