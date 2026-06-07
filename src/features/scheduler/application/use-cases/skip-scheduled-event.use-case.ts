import type { SchedulerRepository } from "../ports";
import type { SkipScheduledEventInput } from "../../domain/scheduler.schema";

export class SkipScheduledEventUseCase {
  constructor(private readonly repository: SchedulerRepository) {}

  async execute(input: SkipScheduledEventInput) {
    const { event } = await this.repository.getScheduledEventWithRule(input.id);

    if (
      event.status !== "pending" &&
      event.status !== "overdue" &&
      event.status !== "rescheduled"
    ) {
      return { status: "already_actioned" as const };
    }

    await this.repository.updateScheduledEvent(event.id, {
      note: input.note,
      status: "skipped",
    });
    await this.repository.markEventNotificationsRead(
      event.id,
      new Date().toISOString(),
    );

    return { status: "skipped" as const };
  }
}
