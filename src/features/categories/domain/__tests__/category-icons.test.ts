import { describe, expect, it } from "vitest";

import { byCommonUse, categoryIconKey } from "../category-icons";

describe("category icons", () => {
  it("keeps a chosen icon and reads old emoji", () => {
    expect(categoryIconKey("fuel", "Food")).toBe("fuel");
    expect(categoryIconKey("🚗")).toBe("transport");
  });

  it("falls back to the name, then to a plain tag", () => {
    expect(categoryIconKey("SH", "Grocery run")).toBe("groceries");
    expect(categoryIconKey(null, "Food & Dining")).toBe("food");
    expect(categoryIconKey(undefined, "Zzz")).toBe("other");
    expect(categoryIconKey(null)).toBe("other");
  });

  it("gives every default category its own icon", () => {
    const defaults = {
      Groceries: "groceries",
      Fuel: "fuel",
      "Mobile & Internet": "internet",
      Insurance: "insurance",
      Subscriptions: "subscriptions",
      Travel: "travel",
      "Personal Care": "care",
      "Family & Kids": "family",
      "Gifts & Donations": "gifts",
      "EMI & Loans": "emi",
      "Taxes & Fees": "taxes",
      Business: "business",
      "Interest & Dividends": "interest",
      "Gifts Received": "gifts",
      Refunds: "refunds",
    };

    for (const [name, key] of Object.entries(defaults)) {
      expect([name, categoryIconKey(null, name)]).toEqual([name, key]);
    }
  });

  it("puts everyday categories first, then the rest by name", () => {
    const sorted = byCommonUse(
      ["Zoo", "Salary", "Art", "Food"].map((name) => ({ name, icon: null })),
    );

    expect(sorted.map((c) => c.name)).toEqual(["Food", "Salary", "Art", "Zoo"]);
  });
});
