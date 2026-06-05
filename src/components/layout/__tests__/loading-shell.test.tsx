import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoadingShell } from "../loading-shell";

describe("LoadingShell", () => {
  it("renders data-free app chrome with inert navigation", () => {
    render(
      <LoadingShell>
        <div>Loading content</div>
      </LoadingShell>,
    );

    expect(screen.getByText("Expense Manager")).toBeVisible();
    expect(screen.getByText("Loading content")).toBeVisible();
    expect(screen.queryByTestId("fab-add-transaction")).toBeNull();
    expect(screen.queryByTestId("bottom-nav-more")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
