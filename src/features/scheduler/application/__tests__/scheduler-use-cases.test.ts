import { beforeEach, describe, expect, it } from "vitest";
import { Money } from "@/shared/domain/value-objects";
import { ConfirmScheduledEventUseCase } from "../use-cases/confirm-scheduled-event.use-case";
import { GenerateScheduledEventUseCase } from "../use-cases/generate-scheduled-event.use-case";
import { RescheduleScheduledEventUseCase } from "../use-cases/reschedule-scheduled-event.use-case";
import { SkipScheduledEventUseCase } from "../use-cases/skip-scheduled-event.use-case";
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

class InMemorySchedulerRepository implements SchedulerRepository {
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

  async getAccountBalance(accountId: AccountId) {
    const balance = this.accounts.get(accountId.value);
    if (!balance) throw new Error(`Missing account ${accountId.value}`);
    return balance;
  }

  async setAccountBalance(accountId: AccountId, balance: Money) {
    if (this.failBalance) throw new Error("Injected balance failure");
    this.accounts.set(accountId.value, balance);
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

const rule: SchedulerRule = {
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

describe("scheduler use cases", () => {
  let repository: InMemorySchedulerRepository;
  beforeEach(() => {
    repository = new InMemorySchedulerRepository();
    repository.rules.set(rule.id, rule);
  });

  it("creates one scheduled event and notification per idempotency key", async () => {
    const useCase = new GenerateScheduledEventUseCase(repository);
    const created = await useCase.execute(rule);
    const duplicate = await useCase.execute(rule);
    expect(created.status).toBe("created");
    expect(duplicate.status).toBe("duplicate");
    expect(repository.events.size).toBe(1);
    expect(repository.notifications).toHaveLength(1);
    expect(repository.notifications[0]).toMatchObject({
      related_entity_id: "loan-1",
      title: "Home loan EMI due",
      type: "loan_emi",
    });
  });

  it("confirms a fixed event and posts the transaction without moving the generated cursor", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    const result = await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    expect(result).toMatchObject({
      status: "confirmed",
      transactionId: "transaction-1",
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(4000);
    expect(repository.events.get(event.id)).toMatchObject({
      actual_amount: 1000,
      status: "confirmed",
      transaction_id: "transaction-1",
    });
    expect(repository.rules.get(rule.id)?.next_due_date).toBe("2026-06-05");
  });

  it("requires an amount for variable ledger events", async () => {
    const variableRule = {
      ...rule,
      amount: null,
      amount_type: "variable" as const,
      schedule_kind: "standard" as const,
    };
    repository.rules.set(rule.id, variableRule);
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(variableRule)
    ).event!;
    await expect(
      new ConfirmScheduledEventUseCase(repository).execute({
        actualAmount: null,
        id: event.id,
        note: null,
        postedDate: "2026-06-05",
      }),
    ).rejects.toThrow("Enter an amount greater than 0");
  });

  it("rolls back transaction and balance when event update fails", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    repository.failEventUpdate = true;
    await expect(
      new ConfirmScheduledEventUseCase(repository).execute({
        actualAmount: null,
        id: event.id,
        note: null,
        postedDate: "2026-06-05",
      }),
    ).rejects.toThrow("Injected event update failure");
    expect(repository.accounts.get("account-1")?.amount).toBe(5000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
    expect(repository.events.get(event.id)?.status).toBe("pending");
  });

  it("skips without posting a ledger transaction", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    await expect(
      new SkipScheduledEventUseCase(repository).execute({
        id: event.id,
        note: "Skipping this month",
      }),
    ).resolves.toEqual({ status: "skipped" });
    expect(repository.transactions.size).toBe(0);
    expect(repository.events.get(event.id)).toMatchObject({
      action_note: "Skipping this month",
      status: "skipped",
    });
    expect(repository.rules.get(rule.id)?.next_due_date).toBe("2026-06-05");
  });

  it("returns inactive when the rule is not active", async () => {
    const result = await new GenerateScheduledEventUseCase(repository).execute({
      ...rule,
      is_active: false,
    });
    expect(result).toEqual({ event: null, status: "inactive" });
  });

  it("confirms without posting a ledger transaction when ledger_action is none", async () => {
    const noLedgerRule = {
      ...rule,
      account_id: null,
      ledger_action: "none" as const,
      schedule_kind: "standard" as const,
    };
    repository.rules.set(rule.id, noLedgerRule);
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(noLedgerRule)
    ).event!;
    const result = await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    expect(result).toEqual({ status: "confirmed_without_ledger" });
    expect(repository.transactions.size).toBe(0);
    expect(repository.accounts.get("account-1")?.amount).toBe(5000);
  });

  it("returns already_actioned when confirming a confirmed event", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    const result = await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    expect(result).toEqual({ status: "already_actioned" });
  });

  it("returns already_actioned when skipping a confirmed event", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    const result = await new SkipScheduledEventUseCase(repository).execute({
      id: event.id,
      note: null,
    });
    expect(result).toEqual({ status: "already_actioned" });
  });

  it("returns already_actioned when rescheduling a confirmed event", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    await new ConfirmScheduledEventUseCase(repository).execute({
      actualAmount: null,
      id: event.id,
      note: null,
      postedDate: "2026-06-05",
    });
    const result = await new RescheduleScheduledEventUseCase(
      repository,
    ).execute({ id: event.id, newDueDate: "2026-06-12", note: null });
    expect(result).toEqual({ status: "already_actioned" });
  });

  it("reschedules pending events to a future date only", async () => {
    const event = (
      await new GenerateScheduledEventUseCase(repository).execute(rule)
    ).event!;
    await expect(
      new RescheduleScheduledEventUseCase(repository).execute({
        id: event.id,
        newDueDate: "2026-06-12",
        note: "Pay next week",
      }),
    ).resolves.toEqual({ status: "rescheduled" });
    expect(repository.events.get(event.id)).toMatchObject({
      due_date: "2026-06-12",
      rescheduled_from: "2026-06-05",
      status: "rescheduled",
    });
    await expect(
      new RescheduleScheduledEventUseCase(repository).execute({
        id: event.id,
        newDueDate: "2026-06-04",
        note: null,
      }),
    ).rejects.toThrow("Choose a new due date after the current due date.");
  });
});
