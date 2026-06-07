import { describe, expect, it } from "vitest";

import { debtEventFromRow, debtFromRow } from "../debt-row.mapper";

describe("debt row mapper", () => {
  it("normalizes debt rows", () => {
    expect(
      debtFromRow({
        account_id: "",
        amount: "1000",
        created_at: "created",
        due_date: "",
        event_total_given: "25",
        event_total_received: "10",
        has_interest: false,
        id: "debt-1",
        is_settled: true,
        interest_mode: "bad",
        interest_rate: null,
        note: "",
        opening_date: "2026-05-01",
        person_name: "Friend",
        recurring_rule_id: "",
        repayment_amount: null,
        repayment_enabled: false,
        repayment_frequency: "bad",
        repayment_interval_days: null,
        repayment_start_date: "",
        settled_at: "",
        status: "bad",
        type: "bad",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      amount: 1000,
      due_date: null,
      interest_mode: null,
      net_balance: -1000,
      note: null,
      repayment_frequency: "monthly",
      settled_at: null,
      status: "settled",
      total_given: 25,
      total_received: 10,
      type: "i_owe",
    });
    expect(
      debtFromRow({
        account_id: "account-1",
        amount: 50,
        created_at: "created",
        due_date: "2026-06-01",
        has_interest: true,
        id: "debt-2",
        is_settled: false,
        interest_mode: "compounding",
        interest_rate: "8.5",
        net_balance: "75",
        note: "Lunch",
        opening_date: null,
        person_name: "Friend",
        recurring_rule_id: "rule-1",
        repayment_amount: "20",
        repayment_enabled: true,
        repayment_frequency: "custom",
        repayment_interval_days: "10",
        repayment_start_date: "2026-06-10",
        settled_at: "settled",
        status: "archived",
        total_given: "100",
        total_received: "25",
        type: "they_owe",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      due_date: "2026-06-01",
      interest_mode: "compounding",
      interest_rate: 8.5,
      net_balance: 75,
      note: "Lunch",
      repayment_frequency: "custom",
      repayment_interval_days: 10,
      settled_at: "settled",
      status: "archived",
      type: "they_owe",
    });
    expect(
      debtFromRow({
        amount: 30,
        created_at: "2026-05-01T10:00:00Z",
        has_interest: true,
        id: "debt-3",
        interest_mode: "simple",
        is_settled: false,
        person_name: "Friend",
        repayment_frequency: "weekly",
        status: "active",
        type: "they_owe",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      interest_mode: "simple",
      net_balance: 30,
      opening_date: "2026-05-01",
      repayment_frequency: "weekly",
      status: "active",
      total_given: 0,
      total_received: 0,
    });
  });

  it("normalizes debt event rows and enum fallbacks", () => {
    const base = {
      amount: "100",
      balance_effect: "-100",
      created_at: "created",
      debt_id: "debt-1",
      event_date: "2026-06-06",
      id: "event-1",
      user_id: "user-1",
    };

    expect(
      debtEventFromRow({
        ...base,
        event_type: "bad",
        notes: "",
        reduces_side: "bad",
        transaction_id: "",
      }),
    ).toMatchObject({
      event_type: "adjustment",
      notes: null,
      reduces_side: null,
      transaction_id: null,
    });

    [
      "i_gave",
      "they_gave",
      "i_repaid",
      "they_repaid",
      "settlement",
      "interest_accrual",
      "top_up",
      "adjustment",
    ].forEach((event_type) => {
      expect(debtEventFromRow({ ...base, event_type }).event_type).toBe(
        event_type,
      );
    });
    ["given_side", "received_side", "net"].forEach((reduces_side) => {
      expect(
        debtEventFromRow({
          ...base,
          event_type: "settlement",
          notes: "Settled",
          reduces_side,
          transaction_id: "transaction-1",
        }),
      ).toMatchObject({
        notes: "Settled",
        reduces_side,
        transaction_id: "transaction-1",
      });
    });
  });

  it("handles net_balance fallback when amount is null", () => {
    const result = debtFromRow({
      amount: null,
      created_at: "created",
      has_interest: false,
      id: "debt-6",
      is_settled: false,
      person_name: "Friend",
      type: "i_owe",
      updated_at: "updated",
      user_id: "user-1",
    });
    expect(result.net_balance === 0).toBe(true);
  });

  it("handles net_balance fallback and status fallback", () => {
    expect(
      debtFromRow({
        amount: "200",
        created_at: "created",
        has_interest: false,
        id: "debt-4",
        is_settled: true,
        person_name: "Friend",
        status: "bad",
        type: "they_owe",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      net_balance: 200,
      status: "settled",
    });
    expect(
      debtFromRow({
        amount: "150",
        created_at: "created",
        has_interest: false,
        id: "debt-5",
        is_settled: false,
        person_name: "Friend",
        status: "bad",
        type: "i_owe",
        updated_at: "updated",
        user_id: "user-1",
      }),
    ).toMatchObject({
      net_balance: -150,
      status: "active",
    });
  });
});
