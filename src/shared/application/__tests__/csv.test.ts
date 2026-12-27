import { describe, expect, it } from "vitest";

import { toCsv } from "../csv";

describe("toCsv", () => {
  it("quotes what would break a row and leaves numbers alone", () => {
    expect(toCsv([["Note", 'say "hi"', "a,b", -5, null]])).toBe(
      'Note,"say ""hi""","a,b",-5,',
    );
  });

  it("stops typed text from running as a spreadsheet formula", () => {
    expect(toCsv([["=1+1"], ["@cmd"], ["-2+3"]])).toBe(
      "'=1+1\r\n'@cmd\r\n'-2+3",
    );
  });
});
