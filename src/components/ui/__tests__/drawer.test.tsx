import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "../drawer";

describe("Drawer", () => {
  it("renders children and title when open", () => {
    render(
      <Drawer open={true} onClose={() => {}} title="Test Title">
        <div>Drawer Content</div>
      </Drawer>,
    );

    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByText("Test Title")).toBeVisible();
    expect(screen.getByText("Drawer Content")).toBeVisible();
  });

  it("does not render when closed", () => {
    render(
      <Drawer open={false} onClose={() => {}} title="Test Title">
        <div>Drawer Content</div>
      </Drawer>,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Drawer Content")).toBeNull();
  });

  it("calls onClose when close button is clicked", () => {
    const onCloseMock = vi.fn();
    render(
      <Drawer open={true} onClose={onCloseMock} title="Test Title">
        <div>Drawer Content</div>
      </Drawer>,
    );

    const closeButton = screen.getByTestId("drawer-close");
    fireEvent.click(closeButton);
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when backdrop is clicked", () => {
    const onCloseMock = vi.fn();
    render(
      <Drawer open={true} onClose={onCloseMock}>
        <div>Drawer Content</div>
      </Drawer>,
    );

    const backdrop = screen.getByTestId("drawer-backdrop");
    fireEvent.click(backdrop);
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it("locks body overflow when open", () => {
    const { rerender } = render(
      <Drawer open={true} onClose={() => {}}>
        <div>Drawer Content</div>
      </Drawer>,
    );

    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <Drawer open={false} onClose={() => {}}>
        <div>Drawer Content</div>
      </Drawer>,
    );

    // Wait for animate-out timing
    expect(document.body.style.overflow).toBe("");
  });
});
