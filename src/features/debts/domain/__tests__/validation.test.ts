import { describe, expect, it } from "vitest";

import { DebtId } from "../value-objects/debt-id";
import { debtFormSchema } from "../debt.schema";
import { getDebtStatus, settledTimestamp } from "../status";
import { validateDebtForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("debt domain", () => {
  it("validates and normalizes debt input", () => {
    const result = validateDebtForm(
      form({
        amount: "1,000",
        due_date: "2026-06-01",
        is_settled: "true",
        note: " Dinner ",
        person_name: " Friend ",
        type: "they_owe",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        amount: 1000,
        isSettled: true,
        personName: "Friend",
        type: "they_owe",
      });
    }
    expect(
      debtFormSchema.safeParse({
        amount: 1,
        due_date: null,
        is_settled: false,
        note: null,
        person_name: "Friend",
        type: "i_owe",
      }).success,
    ).toBe(true);
    expect(DebtId.from(" debt-1 ").value).toBe("debt-1");
  });

  it("returns validation errors and status helpers", () => {
    const result = validateDebtForm(
      form({ amount: "0", due_date: "bad", type: "bad" }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.amount).toBeDefined();
      expect(result.state.fieldErrors?.due_date).toBeDefined();
      expect(result.state.fieldErrors?.person_name).toBeDefined();
    }
    expect(getDebtStatus({ is_settled: true })).toBe("settled");
    expect(getDebtStatus({ is_settled: false })).toBe("open");
    expect(settledTimestamp(false)).toBeNull();
    expect(settledTimestamp(true, new Date("2026-05-26T00:00:00.000Z"))).toBe(
      "2026-05-26T00:00:00.000Z",
    );
    expect(() => DebtId.from(" ")).toThrow("debt id is required.");
  });
});
