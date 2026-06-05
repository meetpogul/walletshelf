import { describe, expect, it } from "vitest";

import { GoalId } from "../value-objects/goal-id";
import {
  calculateGoalProgress,
  clampGoalProgress,
  getGoalStatus,
} from "../progress";
import { goalFormSchema } from "../goal.schema";
import { validateGoalForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("goal domain", () => {
  it("calculates active and achieved progress", () => {
    expect(
      calculateGoalProgress({
        current_amount: 250,
        is_achieved: false,
        target_amount: 1000,
      }),
    ).toEqual({
      displayPercent: 25,
      percent: 25,
      remaining: 750,
      status: "active",
    });

    expect(
      calculateGoalProgress({
        current_amount: 1250,
        is_achieved: false,
        target_amount: 1000,
      }),
    ).toEqual({
      displayPercent: 100,
      percent: 125,
      remaining: 0,
      status: "achieved",
    });
  });

  it("clamps and handles explicit achieved state", () => {
    expect(clampGoalProgress(-10)).toBe(0);
    expect(clampGoalProgress(45)).toBe(45);
    expect(clampGoalProgress(140)).toBe(100);
    expect(
      calculateGoalProgress({
        current_amount: 10,
        is_achieved: false,
        target_amount: 0,
      }),
    ).toMatchObject({ displayPercent: 0, percent: 0, remaining: 0 });
    expect(
      getGoalStatus({
        current_amount: 10,
        is_achieved: true,
        target_amount: 100,
      }),
    ).toBe("achieved");
  });

  it("validates and transforms form values", () => {
    const result = validateGoalForm(
      form({
        color: " teal ",
        current_amount: "1,000",
        deadline: "2026-06-01",
        icon: " EF ",
        is_achieved: "on",
        name: " Emergency fund ",
        target_amount: "5000",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        color: "teal",
        currentAmount: 1000,
        deadline: "2026-06-01",
        icon: "EF",
        isAchieved: true,
        name: "Emergency fund",
        targetAmount: 5000,
      });
    }
    expect(GoalId.from(" goal-1 ").value).toBe("goal-1");

    const withoutCurrentAmount = validateGoalForm(
      form({
        name: "Buffer",
        target_amount: "100",
      }),
    );
    expect(withoutCurrentAmount.ok).toBe(true);
    if (withoutCurrentAmount.ok) {
      expect(withoutCurrentAmount.data.currentAmount).toBe(0);
    }
  });

  it("accepts already-normalized schema values", () => {
    expect(
      goalFormSchema.safeParse({
        color: null,
        current_amount: 0,
        deadline: null,
        icon: null,
        is_achieved: false,
        name: "Emergency fund",
        target_amount: 100,
      }).success,
    ).toBe(true);
  });

  it("returns field errors for invalid form values and id errors", () => {
    const result = validateGoalForm(
      form({ current_amount: "-1", deadline: "bad", target_amount: "0" }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.name).toBeDefined();
      expect(result.state.fieldErrors?.target_amount).toBeDefined();
      expect(result.state.fieldErrors?.current_amount).toBeDefined();
      expect(result.state.fieldErrors?.deadline).toBeDefined();
    }
    expect(() => GoalId.from(" ")).toThrow("goal id is required.");
  });
});
