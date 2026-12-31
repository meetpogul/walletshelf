import { describe, expect, it } from "vitest";

import { accountFormSchema } from "../account.schema";

describe("card balance", () => {
  it("takes what is owed on a card away from the total", () => {
    const parse = (type: string, balance: string) =>
      accountFormSchema.parse({ name: "A", type, balance }).balance;

    expect(parse("credit_card", "8,500")).toBe(-8500);
    expect(parse("credit_card", "-200")).toBe(200);
    expect(parse("credit_card", "0")).toBe(0);
    expect(parse("bank", "8500")).toBe(8500);
  });
});
