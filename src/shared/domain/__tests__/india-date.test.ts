import { describe, expect, it } from "vitest";

import { indiaDateKey } from "../india-date";

describe("indiaDateKey", () => {
  it("is already tomorrow in India late in the UTC evening", () => {
    expect(indiaDateKey(new Date("2026-04-30T19:00:00Z"))).toBe("2026-05-01");
  });

  it("matches UTC during the Indian afternoon", () => {
    expect(indiaDateKey(new Date("2026-05-01T09:00:00Z"))).toBe("2026-05-01");
  });
});
