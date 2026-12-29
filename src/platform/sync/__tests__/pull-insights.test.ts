import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readOne, writeAll } from "@/platform/indexed-db/crud";

vi.mock("@/platform/indexed-db/crud", () => ({
  readOne: vi.fn(),
  writeAll: vi.fn(),
}));

const client = { setQueryData: vi.fn() };
const saved = { id: "current", value: {} } as never;

// Fresh each time: the module remembers that it fetched since opening.
async function open() {
  vi.resetModules();
  const { pullInsights } = await import("../pull-insights");

  return (changed: Parameters<typeof pullInsights>[1]) =>
    pullInsights(client as never, changed);
}

describe("pullInsights", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ total: 1 }) });
    vi.mocked(readOne).mockResolvedValue(undefined);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("keeps Insights on the device and on screen", async () => {
    const pull = await open();

    await pull([]);

    expect(writeAll).toHaveBeenCalledWith("insights_overview", [
      { id: "current", value: { total: 1 } },
    ]);
    expect(client.setQueryData).toHaveBeenCalledWith(["insights"], {
      total: 1,
    });
  });

  it("asks again only when the figures behind it change", async () => {
    const pull = await open();
    await pull([]);
    vi.mocked(readOne).mockResolvedValue(saved);

    await pull(["profiles"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await pull(["transactions"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fetches again when the saved copy was cleared", async () => {
    const pull = await open();
    await pull([]);

    await pull([]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps the saved copy when the server cannot answer", async () => {
    const pull = await open();
    fetchMock.mockResolvedValueOnce({ ok: false });
    await pull([]);
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await expect(pull([])).resolves.toBeUndefined();

    expect(writeAll).not.toHaveBeenCalled();
  });
});
