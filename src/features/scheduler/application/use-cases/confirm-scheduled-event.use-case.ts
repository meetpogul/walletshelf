import { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import { transactionEffect } from "@/features/transactions/domain/balance";
import { Money } from "@/shared/domain/value-objects";

import { resolveScheduledEventAmount } from "../../domain/schedule";

import type { SchedulerRepository } from "../ports";
import type { ConfirmScheduledEventInput } from "../../domain/scheduler.schema";

export class ConfirmScheduledEventUseCase {
  constructor(private readonly repository: SchedulerRepository) {}

  async execute(input: ConfirmScheduledEventInput) {
    if (this.repository.confirmScheduledEventAtomically) {
      const result = await this.repository.confirmScheduledEventAtomically({
        actualAmount: input.actualAmount,
        applyPenalty: input.applyPenalty ?? false,
        eventId: input.id,
        note: input.note,
        postedDate: input.postedDate,
      });

      return result.transactionId
        ? {
            status: result.status,
            transactionId: result.transactionId,
          }
        : { status: result.status };
    }

    if (input.applyPenalty) {
      throw new Error("Loan penalties require atomic database confirmation.");
    }

    const { event, rule } = await this.repository.getScheduledEventWithRule(
      input.id,
    );

    if (
      event.status !== "pending" &&
      event.status !== "overdue" &&
      event.status !== "rescheduled"
    ) {
      return { status: "already_actioned" as const };
    }

    const amount = resolveScheduledEventAmount(rule, input.actualAmount);

    if (rule.ledger_action === "none") {
      await this.repository.updateScheduledEvent(event.id, {
        actualAmount: null,
        note: input.note,
        postedDate: input.postedDate,
        status: "confirmed",
        transactionId: null,
      });
      await this.repository.markEventNotificationsRead(
        event.id,
        new Date().toISOString(),
      );

      return { status: "confirmed_without_ledger" as const };
    }

    if (!rule.account_id) {
      throw new Error("This scheduled event needs a linked account.");
    }

    if (amount === null) {
      throw new Error("This scheduled event needs an amount before posting.");
    }

    const accountId = AccountId.from(rule.account_id);
    const previousBalance = await this.repository.getAccountBalance(accountId);
    const nextBalance = previousBalance.add(
      Money.from(transactionEffect(rule.transaction_type, amount)),
    );
    const inserted = await this.repository.insertTransaction({
      account_id: rule.account_id,
      amount,
      category_id: rule.category_id,
      date: input.postedDate,
      is_recurring: true,
      merchant_name: null,
      note: input.note ?? rule.note ?? rule.name,
      recurring_id: rule.id,
      scheduled_event_id: event.id,
      loan_id:
        rule.linked_entity_type === "loan" ? rule.linked_entity_id : null,
      debt_id:
        rule.linked_entity_type === "debt" ? rule.linked_entity_id : null,
      subscription_id:
        rule.linked_entity_type === "subscription"
          ? rule.linked_entity_id
          : null,
      type: rule.transaction_type,
      user_id: rule.user_id,
    });
    let balanceWasUpdated = false;

    try {
      await this.repository.setAccountBalance(accountId, nextBalance);
      balanceWasUpdated = true;
      await this.repository.updateScheduledEvent(event.id, {
        actualAmount: amount,
        note: input.note,
        postedDate: input.postedDate,
        status:
          rule.ledger_action === "auto_post" ? "auto_posted" : "confirmed",
        transactionId: inserted.id,
      });
      await this.repository.markEventNotificationsRead(
        event.id,
        new Date().toISOString(),
      );
    } catch (error) {
      if (balanceWasUpdated) {
        await this.repository.setAccountBalance(accountId, previousBalance);
      }
      await this.repository.softDeleteTransaction(
        inserted.id,
        new Date().toISOString(),
      );
      throw error;
    }

    return {
      status: "confirmed" as const,
      transactionId: inserted.id,
    };
  }
}
