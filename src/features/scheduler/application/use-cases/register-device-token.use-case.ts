import type { RegisterDeviceTokenInput } from "../../domain/scheduler.schema";
import type { SchedulerRepository } from "../ports";

export class RegisterDeviceTokenUseCase {
  constructor(private readonly repository: SchedulerRepository) {}

  async execute(input: RegisterDeviceTokenInput, userId: string) {
    await this.repository.registerDeviceToken({
      deviceName: input.deviceName,
      deviceType: input.deviceType,
      fcmToken: input.fcmToken,
      userId,
    });
  }
}
