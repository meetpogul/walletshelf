import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DateInput, INVALID_DATE } from "../date-input";

const box = () => screen.getByLabelText("Date");
const sent = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="hidden"]')!.value;

describe("DateInput", () => {
  it("shows DD-MM-YYYY and keeps YYYY-MM-DD", () => {
    const { container } = render(
      <DateInput aria-label="Date" defaultValue="2026-05-07" name="day" />,
    );

    expect(box()).toHaveValue("07-05-2026");
    expect(sent(container)).toBe("2026-05-07");
  });

  it("adds dashes as digits are typed", async () => {
    const onChange = vi.fn();
    render(<DateInput aria-label="Date" onChange={onChange} />);

    await userEvent.type(box(), "07052026");

    expect(box()).toHaveValue("07-05-2026");
    expect(onChange).toHaveBeenLastCalledWith("2026-05-07");
  });

  it("says when the date is not real and never sends it", async () => {
    const { container } = render(<DateInput aria-label="Date" name="day" />);

    await userEvent.type(box(), "31022026");
    await userEvent.tab();

    expect(screen.getByRole("alert")).toHaveTextContent("DD-MM-YYYY");
    expect(box()).toBeInvalid();
    expect(sent(container)).toBe(INVALID_DATE);
  });

  it("refuses a date before the earliest allowed one", async () => {
    render(<DateInput aria-label="Date" min="2026-05-10" />);

    await userEvent.type(box(), "01052026");
    await userEvent.tab();

    expect(screen.getByRole("alert")).toHaveTextContent("from 10-05-2026");
  });

  it("picks a day from the calendar", async () => {
    const onChange = vi.fn();
    render(
      <DateInput
        aria-label="Date"
        defaultValue="2026-05-07"
        onChange={onChange}
      />,
    );

    await userEvent.click(screen.getByLabelText("Open calendar"));
    await userEvent.click(
      screen.getByRole("button", { name: /May 15th, 2026/ }),
    );

    expect(onChange).toHaveBeenCalledWith("2026-05-15");
    expect(box()).toHaveValue("15-05-2026");
  });

  it("sets today from the calendar, and closes without a change", async () => {
    const onChange = vi.fn();
    render(<DateInput aria-label="Date" onChange={onChange} />);

    await userEvent.click(screen.getByLabelText("Open calendar"));
    await userEvent.click(screen.getByTestId("drawer-close"));
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.click(screen.getByLabelText("Open calendar"));
    await userEvent.click(screen.getByRole("button", { name: "Today" }));

    expect(onChange).toHaveBeenCalledWith(toLocal(new Date()));
  });

  it("has no calendar on a field that cannot change", () => {
    render(<DateInput aria-label="Date" readOnly />);

    expect(screen.queryByLabelText("Open calendar")).toBeNull();
  });
});

function toLocal(date: Date) {
  return new Intl.DateTimeFormat("en-CA").format(date);
}
