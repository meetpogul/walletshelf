import { describe, expect, it } from "vitest";

import { subscriptionFromRow } from "../subscription-row.mapper";

describe("subscription row mapper", () => {
  it("normalizes subscription rows and joined summaries", () => {
    expect(
      subscriptionFromRow({
        account_id: "account-1",
        accounts: { id: "account-1", name: "Bank", type: "bank" },
        amount: "799",
        billing_cycle: "bad",
        categories: {
          color: "",
          icon: "",
          id: "category-1",
          name: "Apps",
          type: "bad",
        },
        category_id: "category-1",
        created_at: "created",
        id: "subscription-1",
        is_active: true,
        last_used_date: "",
        name: "Streaming",
        next_renewal_date: "2026-06-01",
        notes: "",
        reminder_days: 3,
        updated_at: "updated",
        url: "",
        user_id: "user-1",
      }),
    ).toMatchObject({
      accounts: { type: "bank" },
      amount: 799,
      billing_cycle: "monthly",
      categories: { color: null, icon: null, type: "both" },
      last_used_date: null,
      notes: null,
      url: null,
    });
    expect(
      subscriptionFromRow({
        amount: 1,
        billing_cycle: "yearly",
        created_at: "created",
        id: "subscription-2",
        is_active: false,
        last_used_date: "2026-05-01",
        name: "App",
        next_renewal_date: "2026-06-01",
        reminder_days: undefined,
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      account_id: null,
      accounts: null,
      billing_cycle: "yearly",
      category_id: null,
      categories: null,
      last_used_date: "2026-05-01",
      reminder_days: 3,
    });
    expect(
      subscriptionFromRow({
        accounts: { id: "account-2", name: "Account", type: "invalid" },
        amount: 1,
        billing_cycle: "monthly",
        categories: {
          color: "blue",
          icon: "tv",
          id: "category-2",
          name: "Media",
          type: "expense",
        },
        created_at: "created",
        id: "subscription-3",
        is_active: true,
        name: "Media",
        next_renewal_date: "2026-06-01",
        notes: "Family",
        updated_at: "updated",
        url: "https://example.com",
        user_id: "user-1",
      }),
    ).toMatchObject({
      accounts: { type: "other" },
      categories: { color: "blue", icon: "tv", type: "expense" },
      notes: "Family",
      url: "https://example.com",
    });
    ["cash", "credit_card", "upi", "wallet", "other"].forEach((type) => {
      expect(
        subscriptionFromRow({
          accounts: { id: "account-1", name: "Account", type },
          amount: 1,
          billing_cycle: "weekly",
          created_at: "created",
          id: `subscription-${type}`,
          is_active: true,
          name: "App",
          next_renewal_date: "2026-06-01",
          updated_at: "updated",
          user_id: "user-1",
        }).accounts?.type,
      ).toBe(type);
    });
    ["income", "expense"].forEach((type) => {
      expect(
        subscriptionFromRow({
          amount: 1,
          billing_cycle: "quarterly",
          categories: { id: "category-1", name: "Category", type },
          created_at: "created",
          id: `subscription-${type}`,
          is_active: true,
          name: "App",
          next_renewal_date: "2026-06-01",
          updated_at: "updated",
          user_id: "user-1",
        }).categories?.type,
      ).toBe(type);
    });
  });
});
