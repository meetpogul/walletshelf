import type { SchedulerRepository } from "../ports";
import type { RescheduleScheduledEventInput } from "../../domain/scheduler.schema";

export class RescheduleScheduledEventUseCase {
  constructor(private readonly repository: SchedulerRepository) {}

  async execute(input: RescheduleScheduledEventInput) {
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

    if (input.newDueDate <= event.due_date) {
      throw new Error("Choose a new due date after the current due date.");
    }

    await this.repository.rescheduleScheduledEvent(event.id, {
      debtId: rule.linked_entity_type === "debt" ? rule.linked_entity_id : null,
      newDueDate: input.newDueDate,
      note: input.note,
    });

    return { status: "rescheduled" as const };
  }
}
