import type { NotificationSettingsInput } from "../domain/insights.schema";

export type NotificationSettingsRepository = {
  update(userId: string, input: NotificationSettingsInput): Promise<void>;
};
