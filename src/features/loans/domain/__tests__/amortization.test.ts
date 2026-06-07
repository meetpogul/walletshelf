import { describe, expect, it } from "vitest";

import {
  calculateLoanEmi,
  calculateLoanPaymentSplit,
  calculateRemainingLoanMonths,
} from "../amortization";

describe("loan amortization", () => {
  it("calculates EMI values for reducing, flat, and zero-interest loans", () => {
    expect(
      calculateLoanEmi({
        annualRate: 0,
        interestType: "reducing",
        principal: 1200,
        tenureMonths: 12,
      }),
    ).toBe(100);
    expect(
      calculateLoanEmi({
        annualRate: 12,
        interestType: "flat",
        principal: 1200,
        tenureMonths: 12,
      }),
    ).toBe(112);
    expect(
      calculateLoanEmi({
        annualRate: 12,
        interestType: "reducing",
        principal: 100000,
        tenureMonths: 12,
      }),
    ).toBeCloseTo(8884.88, 2);
  });

  it("rejects invalid EMI inputs", () => {
    [
      { annualRate: 1, principal: Number.NaN, tenureMonths: 1 },
      { annualRate: Number.NaN, principal: 1, tenureMonths: 1 },
      { annualRate: 1, principal: 1, tenureMonths: 1.5 },
      { annualRate: 1, principal: 0, tenureMonths: 1 },
      { annualRate: -1, principal: 1, tenureMonths: 1 },
      { annualRate: 1, principal: 1, tenureMonths: 0 },
    ].forEach((values) => {
      expect(
        calculateLoanEmi({
          ...values,
          interestType: "reducing",
        }),
      ).toBeNull();
    });
  });

  it("splits loan payments and estimates remaining months", () => {
    expect(
      calculateLoanPaymentSplit({
        annualRate: 12,
        interestType: "reducing",
        outstanding: 10000,
        paymentAmount: 1000,
        principal: 10000,
        tenureMonths: 12,
      }),
    ).toEqual({ interestAmount: 100, principalAmount: 900 });
    expect(
      calculateLoanPaymentSplit({
        annualRate: 12,
        interestType: "flat",
        outstanding: 10000,
        paymentAmount: 50,
        principal: 10000,
        tenureMonths: 12,
      }),
    ).toEqual({ interestAmount: 50, principalAmount: 0 });
    expect(
      calculateRemainingLoanMonths({
        annualRate: 0,
        emiAmount: 500,
        interestType: "reducing",
        outstanding: 1200,
      }),
    ).toBe(3);
    expect(
      calculateRemainingLoanMonths({
        annualRate: 12,
        emiAmount: 1000,
        interestType: "reducing",
        outstanding: 10000,
      }),
    ).toBe(11);
    expect(
      calculateRemainingLoanMonths({
        annualRate: 12,
        emiAmount: 100,
        interestType: "reducing",
        outstanding: 10000,
      }),
    ).toBeNull();
    expect(
      calculateRemainingLoanMonths({
        annualRate: 12,
        emiAmount: 500,
        interestType: "flat",
        outstanding: 1200,
      }),
    ).toBe(3);
  });

  it("rejects invalid remaining-tenure inputs", () => {
    [
      { annualRate: 1, emiAmount: 1, outstanding: Number.NaN },
      { annualRate: 1, emiAmount: Number.NaN, outstanding: 1 },
      { annualRate: Number.NaN, emiAmount: 1, outstanding: 1 },
      { annualRate: 1, emiAmount: 1, outstanding: 0 },
      { annualRate: 1, emiAmount: 0, outstanding: 1 },
      { annualRate: -1, emiAmount: 1, outstanding: 1 },
    ].forEach((values) => {
      expect(
        calculateRemainingLoanMonths({
          ...values,
          interestType: "reducing",
        }),
      ).toBeNull();
    });
  });
});
