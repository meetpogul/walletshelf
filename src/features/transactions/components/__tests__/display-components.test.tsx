import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActionStatus } from "@/components/ui/action-status";

describe("ActionStatus", () => {
  it("renders nothing without a message", () => {
    const { container } = render(
      <ActionStatus state={{ ok: false, message: "" }} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders success and error messages", () => {
    const { rerender } = render(
      <ActionStatus state={{ ok: true, message: "Saved." }} />,
    );

    expect(screen.getByText("Saved.")).toBeVisible();

    rerender(
      <ActionStatus state={{ ok: false, message: "Could not save." }} />,
    );

    expect(screen.getByText("Could not save.")).toBeVisible();
  });
});
