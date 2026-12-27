import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AdvancedSection, FormFooter, useFormSteps } from "../form-steps";

function Form({
  errors = [],
  valid = true,
  stepped = true,
}: {
  errors?: string[];
  valid?: boolean;
  stepped?: boolean;
}) {
  const steps = useFormSteps({
    fields: [["name"], ["amount"]],
    errors,
    validate: vi.fn().mockResolvedValue(valid),
    stepped,
  });

  return (
    <form>
      <div className={steps.panel(0)} data-testid="first" />
      <div className={steps.panel(1)} data-testid="second" />
      <FormFooter status={<p>Status</p>} steps={steps}>
        <button>Save</button>
      </FormFooter>
    </form>
  );
}

const next = () => screen.getByRole("button", { name: "Next" });

describe("form steps", () => {
  it("moves forward and back, with Save on the last screen", async () => {
    render(<Form />);
    expect(screen.getByText("Step 1 of 2")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();

    await userEvent.click(next());
    expect(screen.getByText("Step 2 of 2")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
    expect(screen.getByTestId("first")).toHaveClass("hidden");

    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByTestId("second")).toHaveClass("hidden");
  });

  it("stays put while the screen has a problem", async () => {
    render(<Form valid={false} />);

    await userEvent.click(next());

    expect(screen.getByText("Step 1 of 2")).toBeVisible();
  });

  it("goes to the screen where a new problem is", async () => {
    const view = render(<Form />);
    await userEvent.click(next());

    view.rerender(<Form errors={["name"]} />);

    expect(screen.getByText("Step 1 of 2")).toBeVisible();
  });

  it("is one screen where there is room", () => {
    render(<Form stepped={false} />);

    expect(screen.queryByText(/Step/)).toBeNull();
    expect(screen.getByTestId("second")).not.toHaveClass("hidden");
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
  });
});

function OptionalForm({ errors = [] }: { errors?: string[] }) {
  const steps = useFormSteps({
    fields: [["name"]],
    advanced: ["note"],
    errors,
    validate: vi.fn().mockResolvedValue(true),
    stepped: true,
  });

  return (
    <form>
      <div className={steps.panel(0)} data-testid="main" />
      <AdvancedSection onOpenChange={vi.fn()} open={false} steps={steps}>
        <input aria-label="Note" />
      </AdvancedSection>
      <FormFooter steps={steps}>
        <button>Save</button>
      </FormFooter>
    </form>
  );
}

describe("AdvancedSection on a small screen", () => {
  it("saves from the first screen and opens the options only when asked", async () => {
    const user = userEvent.setup();
    render(<OptionalForm />);

    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByText(/Step 1/)).toBeNull();
    expect(screen.getByLabelText("Note")).not.toBeVisible();

    await user.click(screen.getByText("Advanced options"));

    expect(screen.getByLabelText("Note")).toBeVisible();
    expect(screen.getByTestId("main")).toHaveClass("hidden");
    expect(screen.getByRole("button", { name: "Save" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByTestId("main")).toHaveClass("flex");
    expect(screen.getByLabelText("Note")).not.toBeVisible();
  });

  it("opens by itself when one of its fields has a problem", () => {
    const { rerender } = render(<OptionalForm />);

    rerender(<OptionalForm errors={["note"]} />);

    expect(screen.getByLabelText("Note")).toBeVisible();
  });
});
