import { beforeEach, describe, expect, it, vi } from "vitest";

import { replayChange } from "../replay-action";

const plain = vi.hoisted(() => vi.fn());
const stateful = vi.hoisted(() => vi.fn());
vi.mock("../action-registry", () => ({
  ACTION_REGISTRY: {
    plainAction: { fn: plain, type: "plain" },
    statefulAction: { fn: stateful, type: "stateful" },
  },
}));

describe("replayChange", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("runs the feature's action with the saved fields", async () => {
    stateful.mockResolvedValue({ ok: true, message: "" });

    await expect(
      replayChange("statefulAction", { name: "Cash" }, 10),
    ).resolves.toEqual({ status: "applied" });

    expect((stateful.mock.calls[0][1] as FormData).get("name")).toBe("Cash");
    await expect(replayChange("plainAction", {}, 0)).resolves.toEqual({
      status: "applied",
    });
    expect(plain).toHaveBeenCalled();
  });

  it.each([
    ["an unknown name", "toString", 0],
    ["a negative age", "plainAction", -1],
  ])("runs nothing for %s", async (_, action, ageMs) => {
    await expect(replayChange(action, {}, ageMs)).resolves.toMatchObject({
      status: "failed",
    });
    expect(plain).not.toHaveBeenCalled();
  });

  it("passes on what the action says about a refusal", async () => {
    stateful.mockResolvedValue({ ok: false, message: "Name taken" });

    await expect(replayChange("statefulAction", {}, 0)).resolves.toEqual({
      status: "failed",
      message: "Name taken",
    });
  });

  it.each([
    [
      "rewords a known failure",
      "row-level security",
      "Your sign-in has expired. Sign in again, then retry.",
    ],
    [
      "keeps unrecognised details private",
      "secret internal detail",
      "That didn't work. Try again in a moment.",
    ],
  ])("%s", async (_, thrown, message) => {
    plain.mockRejectedValue(new Error(thrown));

    await expect(replayChange("plainAction", {}, 0)).resolves.toEqual({
      status: "failed",
      message,
    });
  });
});

describe("replayChange when the server is down", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("delays a change the action could not take", async () => {
    stateful.mockResolvedValue({
      ok: false,
      message:
        "Couldn't reach the server. Check your connection and try again.",
    });
    plain.mockRejectedValue(new Error("fetch failed"));

    await expect(replayChange("statefulAction", {}, 0)).resolves.toEqual({
      status: "delayed",
    });
    await expect(replayChange("plainAction", {}, 0)).resolves.toEqual({
      status: "delayed",
    });
  });
});
