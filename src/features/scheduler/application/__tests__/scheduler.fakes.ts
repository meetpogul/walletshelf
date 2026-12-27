import { Money } from "@/shared/domain/value-objects";
import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { NewTransaction } from "@/shared/application/records";
import type {
  NewNotification,
  NewScheduledEvent,
  ScheduledEventActionUpdate,
  SchedulerRepository,
} from "../ports";
import type {
  Notification,
  ScheduledEvent,
  SchedulerRule,
} from "../../domain/types";

export class InMemorySchedulerRepository implements SchedulerRepository {
  accounts = new Map<string, Money>([["account-1", Money.from(5000)]]);
  events = new Map<string, ScheduledEvent>();
  failBalance = false;
  failEventUpdate = false;
  notifications: Notification[] = [];
  rules = new Map<string, SchedulerRule>();
  transactions = new Map<
    string,
    NewTransaction & { deleted_at: string | null; id: string }
  >();

  async createScheduledEvent(input: NewScheduledEvent) {
    const existing = await this.findScheduledEventByKey(input.idempotencyKey);
    if (existing) return { created: false, event: existing };
    const event: ScheduledEvent = {
      actual_amount: null,
      action_note: null,
      created_at: "created",
      due_date: input.dueDate,
      id: `event-${this.events.size + 1}`,
      idempotency_key: input.idempotencyKey,
      posted_date: null,
      recurring_rule_id: input.recurringRuleId,
      rescheduled_from: null,
      status: "pending",
      transaction_id: null,
      updated_at: "updated",
      user_id: input.userId,
    };
    this.events.set(event.id, event);
    return { created: true, event };
  }

  async findScheduledEventByKey(idempotencyKey: string) {
    return (
      [...this.events.values()].find(
        (event) => event.idempotency_key === idempotencyKey,
      ) ?? null
    );
  }

  async getScheduledEventWithRule(eventId: string) {
    const event = this.events.get(eventId);
    if (!event) throw new Error(`Missing event ${eventId}`);
    const rule = this.rules.get(event.recurring_rule_id);
    if (!rule) throw new Error(`Missing rule ${event.recurring_rule_id}`);
    return { event, rule };
  }

  async insertNotification(input: NewNotification) {
    const existing = this.notifications.find(
      (n) =>
        n.scheduled_event_id === input.scheduledEventId &&
        n.type === input.type,
    );
    if (existing) return existing;
    const notification: Notification = {
      body: input.body,
      created_at: "created",
      id: `notification-${this.notifications.length + 1}`,
      is_read: false,
      read_at: null,
      related_entity_id: input.relatedEntityId,
      related_entity_type: input.relatedEntityType,
      scheduled_event_id: input.scheduledEventId,
      status: "pending",
      title: input.title,
      type: input.type,
      updated_at: "updated",
      user_id: input.userId,
    };
    this.notifications.push(notification);
    return notification;
  }

  async updateScheduledEvent(
    eventId: string,
    update: ScheduledEventActionUpdate,
  ) {
    if (this.failEventUpdate) throw new Error("Injected event update failure");
    const event = this.events.get(eventId);
    if (!event) throw new Error(`Missing event ${eventId}`);
    this.events.set(eventId, {
      ...event,
      actual_amount: update.actualAmount ?? event.actual_amount,
      action_note: update.note ?? event.action_note,
      posted_date: update.postedDate ?? event.posted_date,
      status: update.status,
      transaction_id: update.transactionId ?? event.transaction_id,
    });
  }

  async rescheduleScheduledEvent(
    eventId: string,
    input: { debtId: string | null; newDueDate: string; note: string | null },
  ) {
    const event = this.events.get(eventId);
    if (!event) throw new Error(`Missing event ${eventId}`);
    this.events.set(eventId, {
      ...event,
      action_note: input.note,
      due_date: input.newDueDate,
      rescheduled_from: event.due_date,
      status: "rescheduled",
    });
  }

  async updateRuleExecutionState(
    ruleId: string,
    state: { isActive: boolean; nextDueDate: string },
  ) {
    const rule = this.rules.get(ruleId);
    if (!rule) throw new Error(`Missing rule ${ruleId}`);
    this.rules.set(ruleId, {
      ...rule,
      is_active: state.isActive,
      next_due_date: state.nextDueDate,
    });
  }

  async insertTransaction(transaction: NewTransaction) {
    const id = `transaction-${this.transactions.size + 1}`;
    this.transactions.set(id, { ...transaction, deleted_at: null, id });
    return { id };
  }

  async softDeleteTransaction(transactionId: string, deletedAt: string) {
    const transaction = this.transactions.get(transactionId);
    if (transaction)
      this.transactions.set(transactionId, {
        ...transaction,
        deleted_at: deletedAt,
      });
  }

  async shiftAccountBalance(accountId: AccountId, delta: number) {
    if (this.failBalance) throw new Error("Injected balance failure");
    const balance = this.accounts.get(accountId.value);
    if (!balance) {
      throw new Error(`Missing account ${accountId.value}`);
    }
    this.accounts.set(accountId.value, balance.add(Money.from(delta)));
  }

  async registerDeviceToken() {}

  async markEventNotificationsRead(eventId: string, readAt: string) {
    this.notifications = this.notifications.map((n) =>
      n.scheduled_event_id === eventId
        ? { ...n, is_read: true, read_at: readAt }
        : n,
    );
  }
}

export const rule: SchedulerRule = {
  account_id: "account-1",
  amount: 1000,
  amount_type: "fixed",
  category_id: "category-1",
  custom_interval_days: null,
  end_date: null,
  frequency: "monthly",
  id: "rule-1",
  is_active: true,
  ledger_action: "manual_approval",
  linked_entity_id: "loan-1",
  linked_entity_type: "loan",
  name: "Home loan",
  next_due_date: "2026-06-05",
  note: "EMI",
  notification_message: null,
  schedule_kind: "loan",
  transaction_type: "expense",
  user_id: "user-1",
};
