import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

const categoriesQueryMock = vi.hoisted(() => ({
  result: {
    data: [] as unknown[],
    isLoading: false,
  },
}));

const navigationMock = vi.hoisted(() => ({
  edit: null as string | null,
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === "edit" ? navigationMock.edit : null),
  }),
}));

vi.mock("@/components/ui/mobile-form-drawer", () => ({
  MobileFormDrawer: ({
    children,
    title,
    trigger,
  }: {
    children: ReactNode;
    title: string;
    trigger: ReactNode;
  }) => (
    <div>
      <span>{title}</span>
      {trigger}
      {children}
    </div>
  ),
}));

vi.mock("@/features/categories/components/category-form", () => ({
  CategoryFormContainer: ({ category }: { category?: { name: string } }) => (
    <div>{category ? `Form ${category.name}` : "Form create"}</div>
  ),
}));

vi.mock("@/features/categories/hooks/use-categories", () => ({
  useCategories: () => categoriesQueryMock.result,
}));

import { CategoriesView } from "../categories-view";

const categories = [
  {
    id: "category-system",
    user_id: null,
    name: "Food",
    icon: null,
    color: null,
    type: "expense" as const,
    is_default: true,
    created_at: "2026-05-01T00:00:00.000Z",
    updated_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
  },
  {
    id: "category-user",
    user_id: "user-1",
    name: "Side Hustle",
    icon: "SH",
    color: null,
    type: "income" as const,
    is_default: false,
    created_at: "2026-05-01T00:00:00.000Z",
    updated_at: "2026-05-01T00:00:00.000Z",
    deleted_at: null,
  },
];

describe("CategoriesView", () => {
  beforeEach(() => {
    navigationMock.edit = null;
    categoriesQueryMock.result = { data: [] as unknown[], isLoading: false };
  });

  it("renders loading state", () => {
    categoriesQueryMock.result = { data: [] as unknown[], isLoading: true };

    render(<CategoriesView />);

    expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
      "data-variant",
      "cards",
    );
  });

  it("renders empty state", () => {
    render(<CategoriesView />);

    expect(screen.getByText("No categories yet")).toBeVisible();
    expect(screen.getAllByText("Add category")).toHaveLength(2);
  });

  it("renders system and custom categories", () => {
    navigationMock.edit = "category-user";
    categoriesQueryMock.result = { data: categories, isLoading: false };

    render(<CategoriesView />);

    expect(screen.getByText("Food")).toBeVisible();
    expect(screen.getByText("Side Hustle")).toBeVisible();
    expect(screen.getByText("Default")).toBeVisible();
    expect(screen.queryByLabelText("Edit Food")).toBeNull();
    expect(screen.getByLabelText("Edit Side Hustle")).toHaveAttribute(
      "href",
      "/categories?edit=category-user",
    );
    expect(screen.getByLabelText("Delete Side Hustle")).toBeVisible();
    expect(screen.getAllByText("Edit category")).toHaveLength(2);
    expect(screen.getAllByText("Form Side Hustle")).toHaveLength(2);
  });
});
