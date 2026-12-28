import { describe, expect, it } from "vitest";

import { DebtId } from "../value-objects/debt-id";
import { debtEventFormSchema, debtFormSchema } from "../debt.schema";
import { getDebtStatus, settledTimestamp } from "../status";
import { validateDebtEventForm, validateDebtForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("debt domain", () => {
  it("validates and normalizes debt input", () => {
    const result = validateDebtForm(
      form({
        account_id: "account-1",
        amount: "1,000",
        due_date: "2026-06-01",
        is_settled: "true",
        note: " Dinner ",
        opening_date: "2026-05-01",
        person_name: " Friend ",
        repayment_frequency: "monthly",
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
        account_id: "account-1",
        amount: 1,
        due_date: null,
        has_interest: false,
        interest_mode: "",
        interest_rate: null,
        is_settled: false,
        note: null,
        opening_date: "2026-05-01",
        person_name: "Friend",
        repayment_amount: null,
        repayment_enabled: false,
        repayment_frequency: "monthly",
        repayment_interval_days: null,
        repayment_start_date: null,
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

  it("accepts a debt saved with the advanced section closed", () => {
    const result = validateDebtForm(
      form({
        account_id: "account-1",
        amount: "500",
        opening_date: "2026-05-01",
        person_name: "Friend",
        type: "they_owe",
      }),
    );

    expect(result.ok).toBe(true);
  });

  it("normalizes repayment and interest settings", () => {
    const result = debtFormSchema.parse({
      account_id: " account-1 ",
      amount: "2,500",
      due_date: null,
      has_interest: true,
      interest_mode: "",
      interest_rate: "8.5",
      is_settled: false,
      note: 42,
      opening_date: "2026-06-01",
      person_name: " Friend ",
      repayment_amount: "500",
      repayment_enabled: true,
      repayment_frequency: "custom",
      repayment_interval_days: "10",
      repayment_start_date: "2026-06-10",
      type: "they_owe",
    });

    expect(result).toMatchObject({
      accountId: "account-1",
      hasInterest: true,
      interestMode: "simple",
      interestRate: 8.5,
      note: null,
      repaymentAmount: 500,
      repaymentIntervalDays: 10,
      repaymentStartDate: "2026-06-10",
    });

    expect(
      debtFormSchema.parse({
        account_id: "account-1",
        amount: 100,
        due_date: "",
        has_interest: false,
        interest_mode: "compounding",
        interest_rate: 5,
        is_settled: false,
        note: "",
        opening_date: "2026-06-01",
        person_name: "Friend",
        repayment_amount: 10,
        repayment_enabled: false,
        repayment_frequency: "monthly",
        repayment_interval_days: 7,
        repayment_start_date: "2026-06-10",
        type: "i_owe",
      }),
    ).toMatchObject({
      dueDate: null,
      interestMode: null,
      interestRate: null,
      repaymentAmount: null,
      repaymentIntervalDays: null,
      repaymentStartDate: null,
    });
  });

  it("requires complete optional repayment and interest details", () => {
    const result = debtFormSchema.safeParse({
      account_id: "account-1",
      amount: 100,
      due_date: "invalid",
      has_interest: true,
      interest_mode: "",
      interest_rate: "",
      is_settled: false,
      note: null,
      opening_date: "2026-06-01",
      person_name: "Friend",
      repayment_amount: "",
      repayment_enabled: true,
      repayment_frequency: "custom",
      repayment_interval_days: "",
      repayment_start_date: "",
      type: "i_owe",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0]);
      expect(paths).toEqual(
        expect.arrayContaining([
          "due_date",
          "interest_rate",
          "repayment_amount",
          "repayment_interval_days",
          "repayment_start_date",
        ]),
      );
    }
  });

  it("validates cash and non-cash debt events", () => {
    expect(
      validateDebtEventForm(
        form({
          account_id: "account-1",
          allow_overpayment: "on",
          amount: "1,000",
          debt_id: "debt-1",
          event_date: "2026-06-06",
          event_type: "i_repaid",
          notes: " Payment ",
          reduces_side: "given_side",
        }),
      ),
    ).toMatchObject({
      data: {
        accountId: "account-1",
        allowOverpayment: true,
        amount: 1000,
        notes: "Payment",
        reducesSide: "given_side",
      },
      ok: true,
    });

    expect(
      debtEventFormSchema.parse({
        account_id: "",
        allow_overpayment: false,
        amount: 50,
        debt_id: "debt-1",
        event_date: "2026-06-06",
        event_type: "interest_accrual",
        notes: null,
        reduces_side: "",
      }),
    ).toMatchObject({
      accountId: null,
      reducesSide: null,
    });

    const invalid = validateDebtEventForm(
      form({
        amount: "50",
        debt_id: "debt-1",
        event_date: "2026-06-06",
        event_type: "top_up",
      }),
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.state.fieldErrors?.account_id).toBeDefined();
    }
  });
});
