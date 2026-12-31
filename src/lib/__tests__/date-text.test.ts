import { describe, expect, it } from "vitest";

import { fromIso, maskTyped, parseTyped, toIso, toTyped } from "../date-text";

describe("date text", () => {
  it("shows a stored date as DD-MM-YYYY", () => {
    expect(toTyped("2026-05-07")).toBe("07-05-2026");
    expect(toTyped("2026-05-07T10:00:00.000Z")).toBe("07-05-2026");
    expect(toTyped("")).toBe("");
  });

  it("reads typed, pasted and digit-only dates", () => {
    for (const text of [
      "07-05-2026",
      "7/5/2026",
      "07.05.2026",
      "07052026",
      "2026-05-07",
    ]) {
      expect(parseTyped(text)).toBe("2026-05-07");
    }
  });

  it("refuses what is not a real day", () => {
    for (const text of ["31-02-2026", "01-13-2026", "01-01-1800", "7-5", "x"]) {
      expect(parseTyped(text)).toBeNull();
    }
  });

  it("adds dashes while typing but not while deleting", () => {
    expect(maskTyped("07", "0")).toBe("07-");
    expect(maskTyped("07-05", "07-0")).toBe("07-05-");
    expect(maskTyped("07", "07-")).toBe("07");
    expect(maskTyped("2026", "202")).toBe("2026");
    expect(maskTyped("07/0", "07/")).toBe("07/0");
    // Typing the dash the box has already added does not double it.
    expect(maskTyped("31--", "31-")).toBe("31-");
    expect(maskTyped("31-/", "31-")).toBe("31-");
    expect(maskTyped("31-12--", "31-12-")).toBe("31-12-");
  });

  it("turns a calendar day into text and back", () => {
    expect(toIso(fromIso("2026-01-09"))).toBe("2026-01-09");
  });
});
