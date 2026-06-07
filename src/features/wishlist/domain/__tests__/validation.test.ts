import { describe, expect, it } from "vitest";

import { wishlistFormSchema } from "../wishlist.schema";
import { validateWishlistForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("wishlist validation", () => {
  it("validates and normalizes wishlist input", () => {
    const result = validateWishlistForm(
      form({
        amount: "75,000",
        is_purchased: "true",
        name: " Laptop ",
        notes: " For work ",
        priority: "high",
        savings_goal_id: "goal-1",
        target_date: "2026-07-01",
        url: "https://example.com/laptop",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        amount: 75000,
        isPurchased: true,
        name: "Laptop",
        notes: "For work",
        priority: "high",
        savingsGoalId: "goal-1",
        targetDate: "2026-07-01",
        url: "https://example.com/laptop",
      });
    }
  });

  it("defaults missing optional wishlist fields and accepts normalized values", () => {
    const result = validateWishlistForm(
      form({ amount: "100", name: "Course" }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        isPurchased: false,
        priority: "medium",
        savingsGoalId: null,
      });
    }
    expect(
      wishlistFormSchema.safeParse({
        amount: 1,
        is_purchased: false,
        name: "Course",
        notes: null,
        priority: "low",
        savings_goal_id: null,
        target_date: null,
        url: null,
      }).success,
    ).toBe(true);
  });

  it("returns errors for invalid wishlist input", () => {
    const result = validateWishlistForm(
      form({
        amount: "0",
        priority: "urgent",
        target_date: "tomorrow",
        url: "not-a-url",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.name).toBeDefined();
      expect(result.state.fieldErrors?.amount).toBeDefined();
      expect(result.state.fieldErrors?.priority).toBeDefined();
      expect(result.state.fieldErrors?.target_date).toBeDefined();
      expect(result.state.fieldErrors?.url).toBeDefined();
    }
  });
});
