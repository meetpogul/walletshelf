import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type {
  ProjectDetail as ProjectDetailType,
  ProjectWithSummary,
} from "../../domain/types";

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    useActionState: vi.fn(() => [
      actionStateMock.state,
      actionStateMock.formAction,
      actionStateMock.pending,
    ]),
  };
});

import { ProjectDetail } from "../project-detail";
import { ProjectFormContainer } from "../project-form";
import { ProjectList } from "../project-list";

const project: ProjectWithSummary = {
  budget: 10000,
  color: null,
  created_at: "created",
  end_date: "2026-06-10",
  icon: null,
  id: "project-1",
  is_active: true,
  name: "Trip",
  notes: null,
  start_date: "2026-06-01",
  summary: {
    displayPercent: 75,
    percentUsed: 75,
    remaining: 2500,
    spent: 7500,
    status: "active",
  },
  updated_at: "updated",
  user_id: "user-1",
};

describe("project components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders empty and populated project lists", () => {
    const { unmount } = render(<ProjectList projects={[]} />);
    expect(screen.getByText("No projects yet")).toBeVisible();
    unmount();

    render(
      <ProjectList
        projects={[
          project,
          {
            ...project,
            budget: null,
            end_date: null,
            id: "project-2",
            is_active: false,
            start_date: null,
            summary: {
              displayPercent: null,
              percentUsed: null,
              remaining: null,
              spent: 100,
              status: "archived",
            },
          },
          {
            ...project,
            id: "project-3",
            summary: {
              displayPercent: 100,
              percentUsed: 130,
              remaining: -3000,
              spent: 13000,
              status: "active",
            },
          },
          {
            ...project,
            id: "project-4",
            summary: {
              displayPercent: 10,
              percentUsed: null,
              remaining: 9000,
              spent: 1000,
              status: "active",
            },
          },
        ]}
      />,
    );
    expect(screen.getAllByText("Trip")[0]).toBeVisible();
    expect(screen.getAllByText("Active")[0]).toBeVisible();
    expect(screen.getByText("Archived")).toBeVisible();
    expect(screen.getByText("No budget")).toBeVisible();
    expect(screen.getByText("No start - No end")).toBeVisible();
    expect(screen.getByText(/₹3,000 over/)).toBeVisible();
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute(
      "aria-valuenow",
      "75",
    );
    expect(screen.getAllByLabelText("View project")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Edit project")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Archive project")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Resume project")[0]).toBeVisible();
    expect(screen.getAllByLabelText("Delete project")[0]).toBeVisible();
  });

  it("renders project detail and empty state branches", () => {
    const detail: ProjectDetailType = {
      ...project,
      transactions: [
        {
          account_id: "account-1",
          amount: 500,
          category_id: "cat-1",
          categories: null,
          created_at: "created",
          date: "2026-06-02",
          deleted_at: null,
          id: "tx-1",
          merchant_name: null,
          note: null,
          payment_method: null,
          project_id: "project-1",
          savings_goal_id: null,
          time: null,
          type: "expense",
          updated_at: "updated",
          user_id: "user-1",
        },
      ],
    };

    const { rerender } = render(<ProjectDetail project={detail} />);
    expect(screen.getByText("Transaction")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "75",
    );

    rerender(
      <ProjectDetail
        project={{
          ...detail,
          summary: {
            displayPercent: 0,
            percentUsed: null,
            remaining: -50,
            spent: 10050,
            status: "active",
          },
        }}
      />,
    );
    expect(screen.getByText("Over")).toBeVisible();
    expect(screen.getByLabelText("0% spent")).toBeVisible();

    rerender(
      <ProjectDetail
        project={{
          ...project,
          budget: null,
          end_date: null,
          start_date: null,
          summary: {
            displayPercent: null,
            percentUsed: null,
            remaining: null,
            spent: 0,
            status: "active",
          },
          transactions: [],
        }}
      />,
    );
    expect(screen.getByText("No project spending")).toBeVisible();
  });

  it("renders project form states", () => {
    const { unmount } = render(<ProjectFormContainer />);
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByRole("button", { name: /save project/i })).toBeEnabled();
    unmount();

    const editForm = render(<ProjectFormContainer project={project} />);
    expect(
      screen.getByRole("button", { name: /update project/i }),
    ).toBeEnabled();
    editForm.unmount();

    resetActionState({
      fieldErrors: { name: "Project name is required." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    render(<ProjectFormContainer project={project} />);
    expect(screen.getByLabelText("Name")).toHaveValue("Trip");
    expect(screen.getByText("Project name is required.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
  });
});
