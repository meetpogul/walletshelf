import {
  notificationCopyForRule,
  scheduledEventIdempotencyKey,
} from "../../domain/schedule";

import type { SchedulerRepository } from "../ports";
import type { SchedulerRule } from "../../domain/types";

export class GenerateScheduledEventUseCase {
  constructor(private readonly repository: SchedulerRepository) {}

  async execute(rule: SchedulerRule) {
    if (!rule.is_active) {
      return { event: null, status: "inactive" as const };
    }

    const idempotencyKey = scheduledEventIdempotencyKey(
      rule.id,
      rule.next_due_date,
    );
    const { created, event } = await this.repository.createScheduledEvent({
      dueDate: rule.next_due_date,
      idempotencyKey,
      recurringRuleId: rule.id,
      userId: rule.user_id,
    });
    const copy = notificationCopyForRule(rule, rule.next_due_date);

    await this.repository.insertNotification({
      body: copy.body,
      relatedEntityId: rule.linked_entity_id,
      relatedEntityType: rule.linked_entity_type,
      scheduledEventId: event.id,
      title: copy.title,
      type: copy.type,
      userId: rule.user_id,
    });

    return {
      event,
      status: created ? ("created" as const) : ("duplicate" as const),
    };
  }
}
