import { describe, expect, it } from "vitest";

import { formatCurrency } from "../format";

describe("formatCurrency", () => {
  it("shows paise only when there are some", () => {
    expect(formatCurrency(313)).toBe("₹313");
    expect(formatCurrency(312.5)).toBe("₹312.50");
    expect(formatCurrency(78366.07)).toBe("₹78,366.07");
    expect(formatCurrency(0.1 + 0.2)).toBe("₹0.30");
  });
});
