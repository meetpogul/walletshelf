import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendFeedbackAction } from "../actions";

const { getUser, insert, limit } = vi.hoisted(() => ({
  getUser: vi.fn(),
  insert: vi.fn(),
  limit: vi.fn(),
}));

vi.mock("@/lib/api/rate-limit", () => ({ checkRateLimit: limit }));
vi.mock("@/platform/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: { getUser },
    from: () => ({ insert }),
  }),
}));

const idle = { ok: false, message: "", fieldErrors: {} };

function message(value: string) {
  const data = new FormData();
  data.set("message", value);
  return data;
}

const send = (value: string) => sendFeedbackAction(idle, message(value));

describe("sendFeedbackAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    insert.mockResolvedValue({ error: null });
    limit.mockReturnValue({ ok: true });
  });

  it("saves a trimmed message", async () => {
    const result = await send("  Nice app  ");

    expect(result.ok).toBe(true);
    expect(insert).toHaveBeenCalledWith({ message: "Nice app" });
  });

  it.each([
    ["   ", "Write a message"],
    ["x".repeat(2001), "2,000"],
  ])("refuses an unusable message", async (value, expected) => {
    expect((await send(value)).message).toContain(expected);
    expect(insert).not.toHaveBeenCalled();
  });

  it("needs a signed-in person", async () => {
    getUser.mockResolvedValue({ data: { user: null } });

    expect((await send("hi")).message).toContain("Sign in again");
  });

  it("limits how often", async () => {
    limit.mockReturnValue({ ok: false });

    expect((await send("hi")).message).toContain("Too many");
    expect(insert).not.toHaveBeenCalled();
  });

  it("says when it could not be saved", async () => {
    insert.mockResolvedValue({ error: { message: "boom" } });

    const result = await send("hi");

    expect(result.ok).toBe(false);
    expect(result.message).toContain("couldn't be sent");
  });
});
