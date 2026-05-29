import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigationMock = vi.hoisted(() => ({
  pathname: "/",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationMock.pathname,
}));

import { AppNav } from "../app-nav";

describe("AppNav", () => {
  beforeEach(() => {
    navigationMock.pathname = "/";
  });

  it("marks only the dashboard link active on the root route", () => {
    render(<AppNav />);

    screen
      .getAllByRole("link", { name: /dashboard/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
    screen
      .getAllByRole("link", { name: /transactions/i })
      .forEach((link) => expect(link).not.toHaveAttribute("aria-current"));
  });

  it("marks nested transaction routes active", () => {
    navigationMock.pathname = "/transactions/transaction-1/edit";

    render(<AppNav />);

    screen
      .getAllByRole("link", { name: /transactions/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
    screen
      .getAllByRole("link", { name: /dashboard/i })
      .forEach((link) => expect(link).not.toHaveAttribute("aria-current"));
  });

  it("marks nested advanced finance routes active", () => {
    navigationMock.pathname = "/advanced-finance/loans/loan-1";

    render(<AppNav />);

    screen
      .getAllByRole("link", { name: /finance/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
    screen
      .getAllByRole("link", { name: /planning/i })
      .forEach((link) => expect(link).not.toHaveAttribute("aria-current"));
  });

  it("marks insights routes active", () => {
    navigationMock.pathname = "/insights";

    render(<AppNav />);

    screen
      .getAllByRole("link", { name: /insights/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
  });

  it("renders mobile bottom navigation without horizontal scrolling", () => {
    render(<AppNav />);

    expect(screen.getByRole("navigation", { name: /mobile main/i })).toHaveClass(
      "grid",
    );
  });
});
