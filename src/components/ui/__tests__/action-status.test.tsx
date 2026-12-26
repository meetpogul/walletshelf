import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActionStatus } from "../action-status";

describe("ActionStatus", () => {
  it("renders nothing without a message", () => {
    const { container } = render(
      <ActionStatus state={{ ok: false, message: "" }} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("announces a success", () => {
    render(<ActionStatus state={{ ok: true, message: "Debt saved." }} />);

    expect(screen.getByRole("status")).toHaveTextContent("Debt saved.");
  });

  it("names each rejected field in plain words", () => {
    render(
      <ActionStatus
        state={{
          ok: false,
          message: "Check the highlighted fields.",
          fieldErrors: {
            account_id: "Choose an account.",
            repayment_frequency: "Invalid option: expected one of daily",
          },
        }}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Account: Choose an account.");
    expect(alert).toHaveTextContent(
      "Repayment frequency: Choose or enter a valid value.",
    );
  });
});
