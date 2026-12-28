import { afterEach, describe, expect, it, vi } from "vitest";

import { editAwareFetch, runAsEditFrom } from "../edit-context";

function answer(status: number, body: unknown) {
  const fetch = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const sentAge = (fetch: ReturnType<typeof answer>) => {
  const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  return new Headers(init?.headers).get("x-edit-age-ms");
};

describe("edit context", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the age of the change with each request made for it", async () => {
    const fetch = answer(200, []);

    const outcome = await runAsEditFrom(4200, async () => {
      await editAwareFetch("http://db.test/accounts");
      return "saved";
    });

    expect(outcome).toEqual({ result: "saved" });
    expect(sentAge(fetch)).toBe("4200");
  });

  it("adds nothing outside a held change", async () => {
    const fetch = answer(200, []);

    await editAwareFetch("http://db.test/accounts");

    expect(sentAge(fetch)).toBeNull();
  });

  it.each(["newer_edit", "deleted_elsewhere"])(
    "reports %s however the feature words the failure",
    async (reason) => {
      answer(409, { message: reason });

      await expect(
        runAsEditFrom(1, async () => {
          await editAwareFetch("http://db.test/accounts");
          throw new Error("Could not save.");
        }),
      ).resolves.toEqual({ skipped: reason });
    },
  );

  it("leaves other conflicts to the feature", async () => {
    answer(409, { message: "duplicate key value" });

    await expect(
      runAsEditFrom(1, async () => {
        await editAwareFetch("http://db.test/accounts");
        throw new Error("duplicate");
      }),
    ).rejects.toThrow("duplicate");
  });
});
