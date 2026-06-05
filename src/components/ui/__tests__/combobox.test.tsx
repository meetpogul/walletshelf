import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Combobox } from "../combobox";

const testItems = [
  { id: "1", name: "Account One", detail: "Savings" },
  { id: "2", name: "Account Two", detail: "Checking" },
  { id: "3", name: "Category Three" },
];

describe("Combobox", () => {
  it("renders with placeholder when no value selected", () => {
    render(
      <Combobox
        items={testItems}
        value=""
        onChange={() => {}}
        placeholder="Choose something"
      />,
    );

    expect(screen.getByText("Choose something")).toBeVisible();
  });

  it("renders selected item name when value is provided", () => {
    render(<Combobox items={testItems} value="2" onChange={() => {}} />);

    expect(screen.getByText("Account Two")).toBeVisible();
    expect(screen.queryByText("Choose something")).toBeNull();
  });

  it("opens drawers list on trigger click", () => {
    render(
      <Combobox
        items={testItems}
        value=""
        onChange={() => {}}
        title="Selecting Item"
      />,
    );

    const trigger = screen.getByTestId("combobox-trigger");
    fireEvent.click(trigger);

    expect(screen.getByText("Selecting Item")).toBeVisible();
    expect(screen.getByTestId("combobox-search")).toBeVisible();
  });

  it("filters items list matching search input query", () => {
    render(<Combobox items={testItems} value="" onChange={() => {}} />);

    fireEvent.click(screen.getByTestId("combobox-trigger"));

    const searchInput = screen.getByTestId("combobox-search");
    fireEvent.change(searchInput, { target: { value: "one" } });

    expect(screen.getByText("Account One")).toBeVisible();
    expect(screen.queryByText("Account Two")).toBeNull();
  });

  it("calls onChange and closes when option is clicked", () => {
    const onChangeMock = vi.fn();
    render(<Combobox items={testItems} value="" onChange={onChangeMock} />);

    fireEvent.click(screen.getByTestId("combobox-trigger"));

    const option = screen.getByTestId("combobox-option-3");
    fireEvent.click(option);

    expect(onChangeMock).toHaveBeenCalledWith("3");
  });
});
