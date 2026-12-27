import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const createServiceClient = vi.fn();
const processFinanceSchedules = vi.fn();

vi.mock("@/platform/supabase/service", () => ({
  createServiceClient: () => createServiceClient(),
}));
vi.mock("@/features/scheduler/server/processor", () => ({
  processFinanceSchedules: (...args: unknown[]) =>
    processFinanceSchedules(...args),
  todayKey: () => "2026-12-27",
}));

import { GET } from "../route";

function call(secret?: string) {
  return GET(
    new Request("http://localhost/api/cron/finance-schedules", {
      headers: secret ? { authorization: `Bearer ${secret}` } : {},
    }),
  );
}

describe("daily schedules job", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "right");
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: 1, error: null });
    createServiceClient.mockReturnValue({ rpc });
    processFinanceSchedules.mockResolvedValue({
      autoPosted: { failures: [], posted: 1, scanned: 1 },
      generated: { created: 2, duplicate: 0, failures: [], scanned: 2 },
      overdue: { overdue: 0, scanned: 0 },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("refuses a caller without the secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect(createServiceClient).not.toHaveBeenCalled();
  });

  it("stays shut when no secret is configured", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("right")).status).toBe(401);
  });

  it("says so when the service key is missing", async () => {
    createServiceClient.mockReturnValue(null);
    expect((await call("right")).status).toBe(503);
    expect(processFinanceSchedules).not.toHaveBeenCalled();
  });

  it("runs the schedules for India's date", async () => {
    const response = await call("right");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      today: "2026-12-27",
      trials: 1,
    });
    expect(rpc).toHaveBeenCalledWith("create_due_trial_notifications", {
      p_today: "2026-12-27",
    });
  });

  it("fails loudly when the database does", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect((await call("right")).status).toBe(500);
  });
});
