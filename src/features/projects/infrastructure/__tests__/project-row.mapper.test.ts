import { describe, expect, it } from "vitest";

import { projectFromRow } from "../project-row.mapper";

describe("project row mapper", () => {
  it("normalizes project row values", () => {
    expect(
      projectFromRow({
        budget: "12000",
        color: "",
        created_at: "created",
        end_date: "",
        icon: "TR",
        id: "project-1",
        is_active: false,
        name: "Trip",
        notes: "",
        start_date: "2026-06-01",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toEqual({
      budget: 12000,
      color: null,
      created_at: "created",
      end_date: null,
      icon: "TR",
      id: "project-1",
      is_active: false,
      name: "Trip",
      notes: null,
      start_date: "2026-06-01",
      updated_at: "updated",
      user_id: "user-1",
    });
  });

  it("keeps missing budget as null", () => {
    expect(
      projectFromRow({
        created_at: "created",
        id: "project-1",
        is_active: true,
        name: "Trip",
        updated_at: "updated",
        user_id: "user-1",
      }).budget,
      ).toBeNull();
    expect(
      projectFromRow({
        budget: null,
        color: "blue",
        created_at: "created",
        end_date: "2026-06-10",
        icon: "",
        id: "project-2",
        is_active: true,
        name: "Trip",
        notes: "Plan",
        start_date: "",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      budget: null,
      color: "blue",
      end_date: "2026-06-10",
      icon: null,
      notes: "Plan",
      start_date: null,
    });
  });
});
