import { describe, expect, it, vi } from "vitest";

import { RegisterDeviceTokenUseCase } from "../use-cases/register-device-token.use-case";

import type { SchedulerRepository } from "../ports";

describe("RegisterDeviceTokenUseCase", () => {
  it("registers a token for the authenticated user", async () => {
    const registerDeviceToken = vi.fn().mockResolvedValue(undefined);
    const repository = {
      registerDeviceToken,
    } as unknown as SchedulerRepository;

    await new RegisterDeviceTokenUseCase(repository).execute(
      {
        deviceName: "Pixel 5",
        deviceType: "android",
        fcmToken: "token-1",
      },
      "user-1",
    );

    expect(registerDeviceToken).toHaveBeenCalledWith({
      deviceName: "Pixel 5",
      deviceType: "android",
      fcmToken: "token-1",
      userId: "user-1",
    });
  });
});
