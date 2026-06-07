import { describe, expect, it } from "vitest";

import {
  deviceTokenFromRow,
  notificationFromRow,
  scheduledEventFromRow,
  schedulerRuleFromRow,
} from "../scheduler-row.mapper";

describe("scheduler row mappers", () => {
  it("maps scheduled events and their related rules", () => {
    expect(
      scheduledEventFromRow({
        action_note: "Paid",
        actual_amount: "1200.50",
        created_at: "created",
        due_date: "2026-06-06",
        id: "event-1",
        idempotency_key: "rule-1::2026-06-06",
        posted_date: "2026-06-06",
        recurring_rule_id: "rule-1",
        recurring_rules: {
          account_id: "account-1",
          amount: "1200.50",
          amount_type: "variable",
          category_id: "category-1",
          ledger_action: "auto_post",
          linked_entity_id: "loan-1",
          linked_entity_type: "loan",
          name: "Home loan",
          schedule_kind: "loan",
          type: "income",
        },
        rescheduled_from: null,
        status: "confirmed",
        transaction_id: "transaction-1",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      actual_amount: 1200.5,
      rule: {
        amount: 1200.5,
        amount_type: "variable",
        ledger_action: "auto_post",
        transaction_type: "income",
      },
      transaction_id: "transaction-1",
    });
  });

  it("maps nullable event values and related-rule defaults", () => {
    expect(
      scheduledEventFromRow({
        action_note: undefined,
        actual_amount: undefined,
        created_at: "created",
        due_date: "2026-06-06",
        id: "event-2",
        idempotency_key: "rule-2::2026-06-06",
        posted_date: undefined,
        recurring_rule_id: "rule-2",
        recurring_rules: {
          account_id: undefined,
          amount: null,
          amount_type: "other",
          category_id: null,
          ledger_action: "none",
          linked_entity_id: null,
          linked_entity_type: null,
          name: null,
          schedule_kind: null,
          type: "expense",
        },
        rescheduled_from: "2026-06-05",
        status: "pending",
        transaction_id: null,
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      action_note: null,
      actual_amount: null,
      posted_date: null,
      rule: {
        amount: null,
        amount_type: "fixed",
        ledger_action: "none",
        name: "Scheduled event",
        schedule_kind: "standard",
        transaction_type: "expense",
      },
    });

    expect(
      scheduledEventFromRow({
        created_at: "created",
        due_date: "2026-06-06",
        id: "event-3",
        idempotency_key: "rule-3::2026-06-06",
        recurring_rule_id: "rule-3",
        recurring_rules: null,
        status: "pending",
        updated_at: "updated",
        user_id: "user-1",
      }).rule,
    ).toBeUndefined();
  });

  it("maps scheduler rules with supplied values and defaults", () => {
    expect(
      schedulerRuleFromRow({
        account_id: "account-1",
        amount: "50",
        amount_type: "variable",
        category_id: "category-1",
        custom_interval_days: "10",
        end_date: "2026-12-31",
        frequency: "custom",
        id: "rule-1",
        is_active: 1,
        ledger_action: "auto_post",
        linked_entity_id: "subscription-1",
        linked_entity_type: "subscription",
        name: "Hosting",
        next_due_date: "2026-06-10",
        note: "Annual",
        notification_message: "Renew soon",
        schedule_kind: "subscription",
        type: "income",
        user_id: "user-1",
      }),
    ).toMatchObject({
      amount: 50,
      custom_interval_days: 10,
      ledger_action: "auto_post",
      name: "Hosting",
      transaction_type: "income",
    });

    expect(
      schedulerRuleFromRow({
        account_id: null,
        amount: undefined,
        category_id: undefined,
        custom_interval_days: null,
        end_date: undefined,
        frequency: "monthly",
        id: "rule-2",
        is_active: 0,
        name: null,
        next_due_date: "2026-06-10",
        note: "Fallback name",
        notification_message: null,
        type: "expense",
        user_id: "user-1",
      }),
    ).toMatchObject({
      amount: null,
      amount_type: "fixed",
      custom_interval_days: null,
      ledger_action: "manual_approval",
      name: "Fallback name",
      schedule_kind: "standard",
      transaction_type: "expense",
    });
  });

  it("maps notification and device-token rows", () => {
    expect(
      notificationFromRow({
        body: "Due soon",
        created_at: "created",
        id: "notification-1",
        is_read: 1,
        read_at: undefined,
        related_entity_id: null,
        related_entity_type: "loan",
        scheduled_event_id: "event-1",
        status: "sent",
        title: "EMI due",
        type: "loan_emi",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      is_read: true,
      read_at: null,
      related_entity_id: null,
    });

    expect(
      deviceTokenFromRow({
        created_at: "created",
        device_name: null,
        device_type: "web",
        fcm_token: "token-1",
        id: "device-1",
        is_active: true,
        last_refreshed_at: "refreshed",
        user_id: "user-1",
      }),
    ).toMatchObject({
      device_name: null,
      updated_at: "refreshed",
    });

    expect(
      deviceTokenFromRow({
        created_at: "created",
        device_name: "Pixel",
        device_type: "android",
        fcm_token: "token-2",
        id: "device-2",
        is_active: false,
        last_refreshed_at: "refreshed",
        updated_at: "updated",
        user_id: "user-1",
      }).updated_at,
    ).toBe("updated");
  });

  it("falls back ledger_action to manual_approval and name to Scheduled event", () => {
    expect(
      scheduledEventFromRow({
        created_at: "created",
        due_date: "2026-06-06",
        id: "event-4",
        idempotency_key: "rule-4::2026-06-06",
        recurring_rule_id: "rule-4",
        recurring_rules: {
          amount: null,
          ledger_action: "something_else",
          name: null,
          type: "expense",
        },
        status: "pending",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      rule: {
        ledger_action: "manual_approval",
        name: "Scheduled event",
      },
    });
    expect(
      schedulerRuleFromRow({
        frequency: "monthly",
        id: "rule-4",
        name: null,
        next_due_date: "2026-06-10",
        note: null,
        type: "expense",
        user_id: "user-1",
      }),
    ).toMatchObject({
      name: "Scheduled event",
    });
  });
});
