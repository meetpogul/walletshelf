import { describe, expect, it } from "vitest";

import { debtFromRow } from "../debt-row.mapper";

describe("debt row mapper", () => {
  it("normalizes debt rows", () => {
    expect(
      debtFromRow({
        amount: "1000",
        created_at: "created",
        due_date: "",
        id: "debt-1",
        is_settled: true,
        note: "",
        person_name: "Friend",
        settled_at: "",
        type: "bad",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      amount: 1000,
      due_date: null,
      note: null,
      settled_at: null,
      type: "i_owe",
    });
    expect(
      debtFromRow({
        amount: 50,
        created_at: "created",
        due_date: "2026-06-01",
        id: "debt-2",
        is_settled: false,
        note: "Lunch",
        person_name: "Friend",
        settled_at: "settled",
        type: "they_owe",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      due_date: "2026-06-01",
      note: "Lunch",
      settled_at: "settled",
      type: "they_owe",
    });
  });
});
