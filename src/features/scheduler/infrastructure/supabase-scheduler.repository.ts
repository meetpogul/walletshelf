import { rowFromNewTransaction } from "@/shared/infrastructure/transaction-row.mapper";

import {
  notificationFromRow,
  scheduledEventFromRow,
  schedulerRuleFromRow,
} from "./scheduler-row.mapper";
import { confirmScheduledEventRpc } from "./confirm-scheduled-event.rpc";

import type { createClient } from "@/platform/supabase/server";
import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { NewTransaction } from "@/shared/application/records";
import type {
  NewNotification,
  NewScheduledEvent,
  RegisterDeviceTokenRecord,
  ScheduledEventActionUpdate,
  SchedulerRepository,
} from "../application/ports";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseSchedulerRepository implements SchedulerRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async confirmScheduledEventAtomically(input: {
    actualAmount: number | null;
    applyPenalty: boolean;
    eventId: string;
    note: string | null;
    postedDate: string;
  }) {
    return confirmScheduledEventRpc(this.supabase, input);
  }

  async createScheduledEvent(input: NewScheduledEvent) {
    const { data, error } = await this.supabase
      .from("scheduled_events")
      .upsert(
        {
          due_date: input.dueDate,
          idempotency_key: input.idempotencyKey,
          recurring_rule_id: input.recurringRuleId,
          user_id: input.userId,
        },
        {
          ignoreDuplicates: true,
          onConflict: "idempotency_key",
        },
      )
      .select("*")
      .maybeSingle();

    // A rescheduled event can already sit on this date.
    if (error?.code === "23505") {
      const moved = await this.supabase
        .from("scheduled_events")
        .select("*")
        .eq("recurring_rule_id", input.recurringRuleId)
        .eq("due_date", input.dueDate)
        .single();

      if (moved.data) {
        return { created: false, event: scheduledEventFromRow(moved.data) };
      }
    }

    if (error) {
      throw new Error(error.message);
    }

    if (data) {
      return { created: true, event: scheduledEventFromRow(data) };
    }

    const existing = await this.findScheduledEventByKey(input.idempotencyKey);
    if (!existing) {
      throw new Error("Could not create or load the scheduled event.");
    }

    return { created: false, event: existing };
  }

  async findScheduledEventByKey(idempotencyKey: string) {
    const { data, error } = await this.supabase
      .from("scheduled_events")
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? scheduledEventFromRow(data) : null;
  }

  async getScheduledEventWithRule(eventId: string) {
    const { data, error } = await this.supabase
      .from("scheduled_events")
      .select(
        `
          *,
          recurring_rules (
            id,
            user_id,
            account_id,
            category_id,
            type,
            schedule_kind,
            amount_type,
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
          )
        `,
      )
      .eq("id", eventId)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      event: scheduledEventFromRow(data),
      rule: schedulerRuleFromRow(data.recurring_rules),
    };
  }

  async insertNotification(input: NewNotification) {
    const { data, error } = await this.supabase
      .from("notifications")
      .upsert(
        {
          body: input.body,
          related_entity_id: input.relatedEntityId,
          related_entity_type: input.relatedEntityType,
          scheduled_event_id: input.scheduledEventId,
          title: input.title,
          type: input.type,
          user_id: input.userId,
        },
        {
          ignoreDuplicates: true,
          onConflict: "scheduled_event_id,type",
        },
      )
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (data) {
      return notificationFromRow(data);
    }

    const { data: existing, error: existingError } = await this.supabase
      .from("notifications")
      .select("*")
      .eq("scheduled_event_id", input.scheduledEventId)
      .eq("type", input.type)
      .single();

    if (existingError) {
      throw new Error(existingError.message);
    }

    return notificationFromRow(existing);
  }

  async updateScheduledEvent(
    eventId: string,
    update: ScheduledEventActionUpdate,
  ) {
    const { error } = await this.supabase
      .from("scheduled_events")
      .update({
        action_note: update.note,
        actual_amount: update.actualAmount,
        posted_date: update.postedDate,
        status: update.status,
        transaction_id: update.transactionId,
      })
      .eq("id", eventId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async rescheduleScheduledEvent(
    eventId: string,
    input: {
      debtId: string | null;
      newDueDate: string;
      note: string | null;
    },
  ) {
    const { data: current, error: loadError } = await this.supabase
      .from("scheduled_events")
      .select("due_date")
      .eq("id", eventId)
      .single();

    if (loadError) {
      throw new Error(loadError.message);
    }

    const { error } = await this.supabase
      .from("scheduled_events")
      .update({
        action_note: input.note,
        due_date: input.newDueDate,
        rescheduled_from: current.due_date,
        status: "rescheduled",
      })
      .eq("id", eventId);

    if (error) {
      throw new Error(error.message);
    }

    if (input.debtId) {
      const { error: logError } = await this.supabase
        .from("debt_reschedule_log")
        .insert({
          debt_id: input.debtId,
          new_due_date: input.newDueDate,
          notes: input.note,
          original_due_date: current.due_date,
          scheduled_event_id: eventId,
        });

      if (logError) {
        throw new Error(logError.message);
      }
    }
  }

  async updateRuleExecutionState(
    ruleId: string,
    state: { isActive: boolean; nextDueDate: string },
  ) {
    const { error } = await this.supabase
      .from("recurring_rules")
      .update({
        is_active: state.isActive,
        next_due_date: state.nextDueDate,
      })
      .eq("id", ruleId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async insertTransaction(transaction: NewTransaction) {
    const { data, error } = await this.supabase
      .from("transactions")
      .insert(rowFromNewTransaction(transaction))
      .select("id")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return { id: String(data.id) };
  }

  async softDeleteTransaction(transactionId: string, deletedAt: string) {
    const { error } = await this.supabase
      .from("transactions")
      .update({ deleted_at: deletedAt, is_deleted: true })
      .eq("id", transactionId);

    if (error) {
      throw new Error(error.message);
    }
  }

  // Added to the balance inside the database, so a change made on another
  // device at the same moment is not overwritten.
  async shiftAccountBalance(accountId: AccountId, delta: number) {
    const { error } = await this.supabase.rpc("shift_account_balance", {
      p_account_id: accountId.value,
      p_delta: delta,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async registerDeviceToken(input: RegisterDeviceTokenRecord) {
    const { error } = await this.supabase.rpc("register_device_token", {
      p_device_name: input.deviceName,
      p_device_type: input.deviceType,
      p_fcm_token: input.fcmToken,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async markEventNotificationsRead(eventId: string, readAt: string) {
    const { error } = await this.supabase
      .from("notifications")
      .update({ is_read: true, read_at: readAt })
      .eq("scheduled_event_id", eventId)
      .eq("is_read", false);

    if (error) {
      throw new Error(error.message);
    }
  }

  async markNotificationsRead(notificationIds: string[], readAt: string) {
    // In batches: the ids travel in the request address.
    for (let from = 0; from < notificationIds.length; from += 100) {
      const { error } = await this.supabase
        .from("notifications")
        .update({ is_read: true, read_at: readAt })
        .in("id", notificationIds.slice(from, from + 100));

      if (error) {
        throw new Error(error.message);
      }
    }
  }

  async markAllNotificationsRead(userId: string, readAt: string) {
    const { error } = await this.supabase
      .from("notifications")
      .update({ is_read: true, read_at: readAt })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      throw new Error(error.message);
    }
  }

  async deactivateDeviceToken(tokenId: string) {
    const { error } = await this.supabase
      .from("device_tokens")
      .update({ is_active: false })
      .eq("id", tokenId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async retryNotification(notificationId: string) {
    const { error } = await this.supabase
      .from("notifications")
      .update({ status: "pending" })
      .eq("id", notificationId)
      .eq("status", "failed");

    if (error) {
      throw new Error(error.message);
    }
  }
}
