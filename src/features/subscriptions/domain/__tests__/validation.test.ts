import { describe, expect, it } from "vitest";

import { SubscriptionId } from "../value-objects/subscription-id";
import { getNextRenewalDate, getSubscriptionStatus } from "../renewal";
import { subscriptionFormSchema } from "../subscription.schema";
import { validateSubscriptionForm } from "../validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("subscription domain", () => {
  it("validates and normalizes subscription input", () => {
    const result = validateSubscriptionForm(
      form({
        account_id: "account-1",
        amount: "799",
        billing_cycle: "monthly",
        category_id: "category-1",
        is_active: "on",
        ledger_action: "manual_approval",
        last_used_date: "2026-05-20",
        name: " Streaming ",
        next_renewal_date: "2026-06-01",
        notes: " Family ",
        reminder_days: "3",
        url: "https://example.com",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toMatchObject({
        billingCycle: "monthly",
        isActive: true,
        name: "Streaming",
        url: "https://example.com",
      });
    }
    expect(
      subscriptionFormSchema.safeParse({
        account_id: "account-1",
        amount: 1,
        auto_debit: false,
        billing_cycle: "yearly",
        category_id: null,
        custom_interval_days: null,
        foreign_amount: null,
        foreign_currency: "",
        is_foreign: false,
        is_active: false,
        ledger_action: "manual_approval",
        last_used_date: null,
        name: "App",
        next_renewal_date: "2026-01-01",
        notes: null,
        reminder_days: 0,
        trial_end_date: null,
        url: null,
      }).success,
    ).toBe(true);
    expect(SubscriptionId.from(" subscription-1 ").value).toBe(
      "subscription-1",
    );
    const defaulted = validateSubscriptionForm(
      form({
        account_id: "account-1",
        amount: "99",
        billing_cycle: "weekly",
        ledger_action: "manual_approval",
        name: "App",
        next_renewal_date: "2026-06-01",
      }),
    );
    expect(defaulted.ok).toBe(true);
  });

  it("handles renewal cycles, status, and invalid values", () => {
    expect(getNextRenewalDate("2026-05-01", "weekly")).toBe("2026-05-08");
    expect(getNextRenewalDate("2026-05-01", "monthly")).toBe("2026-06-01");
    expect(getNextRenewalDate("2026-05-01", "quarterly")).toBe("2026-08-01");
    expect(getNextRenewalDate("2026-05-01", "yearly")).toBe("2027-05-01");
    expect(getSubscriptionStatus({ is_active: true })).toBe("active");
    expect(getSubscriptionStatus({ is_active: false })).toBe("paused");
    expect(
      getSubscriptionStatus({ is_active: true, status: "cancelled" }),
    ).toBe("cancelled");
    expect(() => getNextRenewalDate("2026-05-01", "custom")).toThrow(
      "Custom subscriptions require an interval.",
    );

    const result = validateSubscriptionForm(
      form({
        amount: "0",
        billing_cycle: "daily",
        last_used_date: "bad",
        next_renewal_date: "bad",
        reminder_days: "-1",
        url: "not-a-url",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.state.fieldErrors?.amount).toBeDefined();
      expect(result.state.fieldErrors?.billing_cycle).toBeDefined();
      expect(result.state.fieldErrors?.name).toBeDefined();
      expect(result.state.fieldErrors?.url).toBeDefined();
    }
    expect(() => SubscriptionId.from(" ")).toThrow(
      "subscription id is required.",
    );
  });

  it("normalizes custom and foreign subscriptions", () => {
    expect(
      subscriptionFormSchema.parse({
        account_id: " account-1 ",
        amount: "1,250",
        auto_debit: true,
        billing_cycle: "custom",
        category_id: 42,
        custom_interval_days: "14",
        foreign_amount: "",
        foreign_currency: "",
        is_active: true,
        is_foreign: false,
        last_used_date: "",
        ledger_action: "auto_post",
        name: " Hosting ",
        next_renewal_date: "2026-06-15",
        notes: 42,
        reminder_days: "2",
        trial_end_date: null,
        url: "",
      }),
    ).toMatchObject({
      accountId: "account-1",
      autoDebit: true,
      categoryId: null,
      customIntervalDays: 14,
      foreignAmount: null,
      foreignCurrency: null,
      name: "Hosting",
      notes: null,
      url: null,
    });

    expect(
      subscriptionFormSchema.parse({
        account_id: "account-1",
        amount: 850,
        auto_debit: "on",
        billing_cycle: "monthly",
        category_id: null,
        custom_interval_days: null,
        foreign_amount: "10",
        foreign_currency: "USD",
        is_active: "true",
        is_foreign: "true",
        last_used_date: "2026-05-01",
        ledger_action: "manual_approval",
        name: "Cloud",
        next_renewal_date: "2026-06-15",
        notes: "",
        reminder_days: 3,
        trial_end_date: "2026-06-10",
        url: "https://example.com/billing",
      }),
    ).toMatchObject({
      customIntervalDays: null,
      foreignAmount: 10,
      foreignCurrency: "USD",
      isActive: true,
    });
  });

  it("coerces empty foreign currency to null in transform", () => {
    const result = subscriptionFormSchema.safeParse({
      account_id: "account-1",
      amount: 100,
      auto_debit: false,
      billing_cycle: "monthly",
      category_id: null,
      custom_interval_days: null,
      foreign_amount: 10,
      foreign_currency: "",
      is_active: true,
      is_foreign: true,
      last_used_date: null,
      ledger_action: "manual_approval",
      name: "App",
      next_renewal_date: "2026-01-01",
      notes: null,
      reminder_days: 3,
      trial_end_date: null,
      url: null,
    });
    expect(result.success).toBe(false);
  });

  it("rejects incomplete advanced subscription settings", () => {
    const base = {
      account_id: "",
      amount: 100,
      auto_debit: false,
      billing_cycle: "custom",
      category_id: null,
      custom_interval_days: "",
      foreign_amount: "",
      foreign_currency: "",
      is_active: true,
      is_foreign: true,
      last_used_date: null,
      ledger_action: "auto_post",
      name: "Cloud",
      next_renewal_date: "2026-06-10",
      notes: null,
      reminder_days: 2,
      trial_end_date: "2026-06-11",
      url: null,
    };
    const result = subscriptionFormSchema.safeParse(base);

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0]);
      expect(paths).toEqual(
        expect.arrayContaining([
          "account_id",
          "custom_interval_days",
          "foreign_amount",
          "ledger_action",
          "trial_end_date",
        ]),
      );
    }
  });
});
