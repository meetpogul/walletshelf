import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

const navigationMock = vi.hoisted(() => ({
  pathname: "/dashboard",
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationMock.pathname,
  useRouter: () => ({
    push: navigationMock.push,
    replace: navigationMock.replace,
    back: navigationMock.back,
  }),
}));

import { AppNav } from "../app-nav";
import {
  APP_UI_QUERY_KEY,
  initialAppUiState,
  type AppUiState,
} from "@/lib/ui/use-app-ui-state";

let queryClient: QueryClient;

function renderNav(element: ReactElement) {
  return render(
    <QueryClientProvider client={queryClient}>{element}</QueryClientProvider>,
  );
}

function getUiState() {
  return (
    queryClient.getQueryData<AppUiState>(APP_UI_QUERY_KEY) ?? initialAppUiState
  );
}

describe("AppNav", () => {
  beforeEach(() => {
    navigationMock.pathname = "/dashboard";
    window.history.replaceState({}, "", "/dashboard");
    queryClient = new QueryClient();
    queryClient.setQueryData(APP_UI_QUERY_KEY, initialAppUiState);
  });

  it("marks only the dashboard link active on the root route", () => {
    renderNav(<AppNav />);

    screen
      .getAllByRole("link", { name: /dashboard/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
    screen
      .getAllByRole("link", { name: /transactions/i })
      .forEach((link) => expect(link).not.toHaveAttribute("aria-current"));
  });

  it("marks nested transaction routes active", () => {
    navigationMock.pathname = "/transactions/transaction-1/edit";

    renderNav(<AppNav />);

    screen
      .getAllByRole("link", { name: /transactions/i })
      .forEach((link) => expect(link).toHaveAttribute("aria-current", "page"));
    screen
      .getAllByRole("link", { name: /dashboard/i })
      .forEach((link) => expect(link).not.toHaveAttribute("aria-current"));
  });

  it("renders only top navigation when variant is top", () => {
    renderNav(<AppNav variant="top" />);

    expect(screen.getByRole("navigation", { name: /desktop/i })).toBeVisible();
    expect(screen.queryByRole("navigation", { name: /bottom/i })).toBeNull();
  });

  it("renders only bottom navigation when variant is bottom", () => {
    renderNav(<AppNav variant="bottom" />);

    expect(screen.getByRole("navigation", { name: /bottom/i })).toBeVisible();
    expect(screen.queryByRole("navigation", { name: /desktop/i })).toBeNull();
  });

  it("opens transaction drawer when FAB is clicked", () => {
    renderNav(<AppNav variant="bottom" />);

    const fab = screen.getByTestId("fab-add-transaction");
    fireEvent.click(fab);

    expect(getUiState().isTransactionDrawerOpen).toBe(true);
  });

  it("opens more drawer when More is clicked", () => {
    renderNav(<AppNav variant="bottom" />);

    const moreBtn = screen.getByTestId("bottom-nav-more");
    fireEvent.click(moreBtn);

    expect(getUiState().isMoreDrawerOpen).toBe(true);
  });

  it.each([
    ["/accounts", "account"],
    ["/categories", "category"],
    ["/budgets", "budget"],
  ])("opens the %s page modal from the mobile FAB", (pathname, modal) => {
    navigationMock.pathname = pathname;
    renderNav(<AppNav variant="bottom" />);

    fireEvent.click(screen.getByTestId("fab-add-transaction"));

    expect(getUiState().activeModal).toBe(modal);
    expect(getUiState().isTransactionDrawerOpen).toBe(false);
  });

  it("opens the active planning modal from the mobile FAB", () => {
    navigationMock.pathname = "/planning";
    window.history.replaceState({}, "", "/planning?section=projects");
    renderNav(<AppNav variant="bottom" />);

    fireEvent.click(screen.getByTestId("fab-add-transaction"));

    expect(getUiState().activeModal).toBe("projects");
  });

  it("falls back to goals when the planning section is not set", () => {
    navigationMock.pathname = "/planning";
    window.history.replaceState({}, "", "/planning");
    renderNav(<AppNav variant="bottom" />);

    fireEvent.click(screen.getByTestId("fab-add-transaction"));

    expect(getUiState().activeModal).toBe("goals");
  });

  it("opens the active advanced finance modal from the mobile FAB", () => {
    navigationMock.pathname = "/advanced-finance";
    window.history.replaceState(
      {},
      "",
      "/advanced-finance?section=subscriptions",
    );
    renderNav(<AppNav variant="bottom" />);

    fireEvent.click(screen.getByTestId("fab-add-transaction"));

    expect(getUiState().activeModal).toBe("subscriptions");
  });

  it("falls back to loans when the advanced finance section is not set", () => {
    navigationMock.pathname = "/advanced-finance";
    window.history.replaceState({}, "", "/advanced-finance");
    renderNav(<AppNav variant="bottom" />);

    fireEvent.click(screen.getByTestId("fab-add-transaction"));

    expect(getUiState().activeModal).toBe("loans");
  });

  it("uses view transition router on NavLink click", () => {
    renderNav(<AppNav variant="top" />);
    fireEvent.click(screen.getByRole("link", { name: /transactions/i }));
    expect(navigationMock.push).toHaveBeenCalledWith("/transactions");
  });

  it("prefetches route on NavLink pointer enter", () => {
    renderNav(<AppNav variant="top" />);
    const link = screen.getByRole("link", { name: /transactions/i });
    fireEvent.pointerEnter(link);
    expect(link).toHaveAttribute("href", "/transactions");
  });
});
