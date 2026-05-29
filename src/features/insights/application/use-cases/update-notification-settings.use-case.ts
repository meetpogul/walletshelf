import type { NotificationSettingsInput } from "../../domain/insights.schema";
import type { NotificationSettingsRepository } from "../ports";

export class UpdateNotificationSettingsUseCase {
  constructor(
    private readonly repository: NotificationSettingsRepository,
  ) {}

  execute(userId: string, input: NotificationSettingsInput) {
    return this.repository.update(userId, input);
  }
}
