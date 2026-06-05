import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Keypad, evaluateExpression } from "../keypad";

describe("Keypad mathematical expression parser", () => {
  it("evaluates additions and subtractions correctly", () => {
    expect(evaluateExpression("100+50")).toBe("150");
    expect(evaluateExpression("200-50")).toBe("150");
    expect(evaluateExpression("100+50-25")).toBe("125");
    expect(evaluateExpression("120.5+10")).toBe("130.5");
  });

  it("handles empty and malformed expressions gracefully", () => {
    expect(evaluateExpression("")).toBe("");
    expect(evaluateExpression("abc")).toBe("");
    expect(evaluateExpression("++--")).toBe("0");
  });
});

describe("Keypad UI component", () => {
  it("calls onChange with clicked digit", () => {
    const onChangeMock = vi.fn();
    render(<Keypad value="" onChange={onChangeMock} />);

    fireEvent.click(screen.getByTestId("keypad-btn-5"));
    expect(onChangeMock).toHaveBeenCalledWith("5");
  });

  it("appends clicked key to existing value", () => {
    const onChangeMock = vi.fn();
    render(<Keypad value="10" onChange={onChangeMock} />);

    fireEvent.click(screen.getByTestId("keypad-btn-0"));
    expect(onChangeMock).toHaveBeenCalledWith("100");
  });

  it("handles backspace key actions", () => {
    const onChangeMock = vi.fn();
    render(<Keypad value="150" onChange={onChangeMock} />);

    fireEvent.click(screen.getByTestId("keypad-btn-backspace"));
    expect(onChangeMock).toHaveBeenCalledWith("15");
  });

  it("handles clear key actions", () => {
    const onChangeMock = vi.fn();
    render(<Keypad value="150" onChange={onChangeMock} />);

    fireEvent.click(screen.getByTestId("keypad-btn-clear"));
    expect(onChangeMock).toHaveBeenCalledWith("");
  });

  it("handles Done key action: evaluates math and triggers onDone callback", () => {
    const onChangeMock = vi.fn();
    const onDoneMock = vi.fn();
    render(
      <Keypad value="120+30" onChange={onChangeMock} onDone={onDoneMock} />,
    );

    fireEvent.click(screen.getByTestId("keypad-btn-done"));
    expect(onChangeMock).toHaveBeenCalledWith("150");
    expect(onDoneMock).toHaveBeenCalledTimes(1);
  });
});
