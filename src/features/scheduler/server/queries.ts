import { indiaDateKey } from "@/shared/domain/india-date";
import "server-only";

import { createClient } from "@/platform/supabase/server";

import {
  deviceTokenFromRow,
  notificationFromRow,
  scheduledEventFromRow,
  schedulerRuleFromRow,
} from "../infrastructure/scheduler-row.mapper";

import type { ScheduledEvent, ScheduledEventStatus } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type LoanScheduleRow = {
  end_date: string;
  id: string;
  informal_mode: string | null;
  outstanding_amount: number | string;
  penalty_amount: number | string | null;
  penalty_type: "compounding" | "flat_fee" | null;
};

const schedulerRuleColumns = `
  id,
  user_id,
  account_id,
  category_id,
  type,
  schedule_kind,
  amount_type,
  anchor_day,
  amount,
  ledger_action,
  frequency,
  custom_interval_days,
  next_due_date,
  end_date,
  name,
  note,
  notification_message,
  linked_entity_type,
  linked_entity_id,
  is_active
`;

export async function getDueSchedulerRules(
  supabase: SupabaseClient,
  dueOn = todayKey(),
) {
  const { data, error } = await supabase
    .from("recurring_rules")
    .select(schedulerRuleColumns)
    .eq("is_active", true)
    .eq("is_deleted", false)
    .lte("next_due_date", dueOn)
    .order("next_due_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: Record<string, unknown>) =>
    schedulerRuleFromRow(row),
  );
}

export async function getNotifications(
  supabase: SupabaseClient,
  options: { limit?: number; unreadOnly?: boolean } = {},
) {
  let query = supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (options.unreadOnly) {
    query = query.eq("is_read", false);
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: Record<string, unknown>) =>
    notificationFromRow(row),
  );
}

export async function getDeviceTokens(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("device_tokens")
    .select("*")
    .order("last_refreshed_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: Record<string, unknown>) =>
    deviceTokenFromRow(row),
  );
}

export async function getScheduledEvents(
  supabase: SupabaseClient,
  options: {
    dueOn?: string;
    limit?: number;
    statuses?: ScheduledEventStatus[];
  } = {},
) {
  let query = supabase
    .from("scheduled_events")
    .select(
      "*, recurring_rules(name,amount,amount_type,account_id,category_id,type,ledger_action,schedule_kind,linked_entity_type,linked_entity_id)",
    )
    .order("due_date", { ascending: true });

  if (options.dueOn) {
    query = query.lte("due_date", options.dueOn);
  }

  if (options.statuses?.length === 1) {
    query = query.eq("status", options.statuses[0]);
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  const events: ScheduledEvent[] = (data ?? []).map(
    (row: Record<string, unknown>) => scheduledEventFromRow(row),
  );
  const loanIds = [
    ...new Set(
      events
        .filter(
          (event) =>
            event.rule?.schedule_kind === "loan" && event.rule.linked_entity_id,
        )
        .map((event) => event.rule?.linked_entity_id as string),
    ),
  ];

  if (loanIds.length > 0) {
    const { data: loans, error: loanError } = await supabase
      .from("loans")
      .select(
        "id,end_date,informal_mode,outstanding_amount,penalty_amount,penalty_type",
      )
      .in("id", loanIds);

    if (loanError) {
      throw new Error(loanError.message);
    }

    const loanMap = new Map(
      ((loans ?? []) as LoanScheduleRow[]).map((loan) => [loan.id, loan]),
    );
    for (const event of events) {
      const loan = event.rule?.linked_entity_id
        ? loanMap.get(event.rule.linked_entity_id)
        : undefined;
      if (
        event.rule &&
        loan?.informal_mode === "interest_only" &&
        event.due_date >= String(loan.end_date)
      ) {
        event.rule.amount = Number(loan.outstanding_amount);
      }
      event.loan_penalty =
        loan?.penalty_type && Number(loan.penalty_amount) > 0
          ? {
              amount: Number(loan.penalty_amount),
              type: loan.penalty_type,
            }
          : null;
    }
  }

  if (!options.statuses || options.statuses.length <= 1) {
    return events;
  }

  return events.filter((event: ScheduledEvent) =>
    options.statuses?.includes(event.status),
  );
}

function todayKey() {
  return indiaDateKey();
}

/** Events the app should post by itself: due, still open, schedule not deleted. */
export async function getDueAutoPostEvents(
  supabase: SupabaseClient,
  dueOn: string,
) {
  const { data, error } = await supabase
    .from("scheduled_events")
    .select(
      "id,user_id,due_date,recurring_rules!inner(ledger_action,is_deleted)",
    )
    .in("status", ["pending", "overdue", "rescheduled"])
    .lte("due_date", dueOn)
    .eq("recurring_rules.ledger_action", "auto_post")
    .eq("recurring_rules.is_deleted", false)
    .order("due_date", { ascending: true })
    .limit(1000);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as Array<{
    due_date: string;
    id: string;
    user_id: string;
  }>;
}
