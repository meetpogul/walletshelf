import { describe, expect, it } from "vitest";

import { goalFromRow } from "../goal-row.mapper";

describe("goal row mapper", () => {
  it("normalizes goal row values", () => {
    expect(
      goalFromRow({
        color: "",
        created_at: "created",
        current_amount: "1250.5",
        deadline: "",
        icon: "EF",
        id: "goal-1",
        is_achieved: true,
        name: "Emergency",
        target_amount: "5000",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toEqual({
      color: null,
      created_at: "created",
      current_amount: 1250.5,
      deadline: null,
      icon: "EF",
      id: "goal-1",
      is_achieved: true,
      name: "Emergency",
      target_amount: 5000,
      updated_at: "updated",
      user_id: "user-1",
    });
    expect(
      goalFromRow({
        color: "teal",
        created_at: "created",
        current_amount: 0,
        deadline: "2026-12-31",
        icon: "",
        id: "goal-2",
        is_achieved: false,
        name: "Trip",
        target_amount: 100,
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      color: "teal",
      deadline: "2026-12-31",
      icon: null,
    });
  });
});
