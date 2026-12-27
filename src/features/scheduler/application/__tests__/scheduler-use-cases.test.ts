import { beforeEach, describe, expect, it } from "vitest";
import { ConfirmScheduledEventUseCase } from "../use-cases/confirm-scheduled-event.use-case";
import { GenerateScheduledEventUseCase } from "../use-cases/generate-scheduled-event.use-case";
import { RescheduleScheduledEventUseCase } from "../use-cases/reschedule-scheduled-event.use-case";
import { SkipScheduledEventUseCase } from "../use-cases/skip-scheduled-event.use-case";
import { InMemorySchedulerRepository, rule } from "./scheduler.fakes";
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
