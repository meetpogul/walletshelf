import { describe, expect, it } from "vitest";

import { friendlyMessage } from "../friendly-message";

describe("friendlyMessage", () => {
  it.each([
    ['duplicate key value violates unique constraint "x"', "already have one"],
    ["insert violates foreign key constraint", "no longer exists"],
    ["new row violates row-level security policy", "Sign in again"],
    ["TypeError: fetch failed", "Couldn't reach the server"],
    ["JSON object requested, multiple (or no) rows returned", "Refresh"],
    ['new row violates check constraint "amount"', "isn't allowed"],
    ["An error occurred in the Server Components render.", "our side"],
    ['column "x" of relation "y" does not exist', "our side"],
  ])("puts %s plainly", (raw, expected) => {
    expect(friendlyMessage(raw)).toContain(expected);
  });

  it("leaves messages written for people alone", () => {
    const message = "Choose one of your accounts.";

    expect(friendlyMessage(message)).toBe(message);
  });
});
