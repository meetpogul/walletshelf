import { describe, expect, it } from "vitest";

import { wishlistItemFromRow } from "../wishlist-row.mapper";

describe("wishlist row mapper", () => {
  it("normalizes wishlist rows and joined goal summaries", () => {
    expect(
      wishlistItemFromRow({
        amount: "75000",
        created_at: "created",
        id: "item-1",
        is_purchased: true,
        name: "Laptop",
        notes: "",
        priority: "high",
        purchased_at: "2026-05-24",
        savings_goal_id: "goal-1",
        savings_goals: {
          current_amount: "1000",
          id: "goal-1",
          is_achieved: false,
          name: "Laptop goal",
          target_amount: "75000",
        },
        target_date: "",
        updated_at: "updated",
        url: "https://example.com",
        user_id: "user-1",
      }),
    ).toMatchObject({
      amount: 75000,
      is_purchased: true,
      notes: null,
      priority: "high",
      savings_goals: {
        current_amount: 1000,
        target_amount: 75000,
      },
      target_date: null,
    });
  });

  it("defaults invalid priority and missing goal to medium/null", () => {
    expect(
      wishlistItemFromRow({
        amount: 1,
        created_at: "created",
        id: "item-1",
        is_purchased: false,
        name: "Item",
        priority: "urgent",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      priority: "medium",
      purchased_at: null,
      savings_goal_id: null,
      savings_goals: null,
      target_date: null,
      url: null,
    });
    expect(
      wishlistItemFromRow({
        amount: 1,
        created_at: "created",
        id: "item-2",
        is_purchased: false,
        name: "Item",
        notes: "Plan",
        priority: "medium",
        target_date: "2026-07-01",
        updated_at: "updated",
        url: "",
        user_id: "user-1",
      }),
    ).toMatchObject({
      notes: "Plan",
      target_date: "2026-07-01",
      url: null,
    });
  });
});
