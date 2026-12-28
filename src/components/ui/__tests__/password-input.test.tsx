import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PasswordInput } from "../password-input";

describe("PasswordInput", () => {
  it("shows and hides what was typed, without submitting", () => {
    render(<PasswordInput aria-label="Secret" defaultValue="open sesame" />);
    const box = screen.getByLabelText("Secret");

    expect(box).toHaveAttribute("type", "password");

    const eye = screen.getByRole("button", { name: "Show password" });
    expect(eye).toHaveAttribute("type", "button");
    fireEvent.click(eye);

    expect(box).toHaveAttribute("type", "text");
    expect(box).toHaveValue("open sesame");

    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(box).toHaveAttribute("type", "password");
  });
});
