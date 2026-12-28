import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NeedsInternet } from "../needs-internet";

describe("NeedsInternet", () => {
  it.each([
    ["first-load", "Needs internet for the first load"],
    ["feature", "Needs internet for this feature"],
  ] as const)("says why for %s", (reason, title) => {
    render(<NeedsInternet reason={reason} />);

    expect(screen.getByRole("status")).toHaveTextContent(title);
  });

  it("fits on one line where there is little room", () => {
    render(<NeedsInternet action={<button>Back</button>} inline />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Needs internet for this feature",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
