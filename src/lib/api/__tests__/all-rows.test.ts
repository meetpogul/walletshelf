import { describe, expect, it, vi } from "vitest";

import { PAGE_SIZE, readAllRows } from "../all-rows";

const table = (size: number) => {
  const rows = Array.from({ length: size }, (_, id) => id);
  return vi.fn(async (from: number, to: number) => ({
    data: rows.slice(from, to + 1),
    error: null,
  }));
};

describe("readAllRows", () => {
  it.each([
    [0, 1],
    [PAGE_SIZE - 1, 1],
    [PAGE_SIZE, 2],
    [PAGE_SIZE * 2 + 101, 3],
  ])("returns all %i rows in %i reads", async (size, reads) => {
    const readPage = table(size);

    const rows = await readAllRows(readPage);

    expect(rows).toHaveLength(size);
    expect(new Set(rows).size).toBe(size);
    expect(readPage).toHaveBeenCalledTimes(reads);
  });

  it("stops on a database error", async () => {
    await expect(
      readAllRows(async () => ({ data: null, error: { message: "boom" } })),
    ).rejects.toThrow("boom");
  });
});
