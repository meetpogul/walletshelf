"use client";

import Link from "next/link";
import {
  ArchiveIcon,
  EyeIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { PROJECT_STATUS_LABELS } from "@/features/projects/domain/constants";
import {
  deleteProjectAction,
  setProjectActiveAction,
} from "@/features/projects/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

import type { ProjectWithSummary } from "@/features/projects/domain/types";

type ProjectListProps = {
  projects: ProjectWithSummary[];
};

export function ProjectList({ projects }: ProjectListProps) {
  if (projects.length === 0) {
    return (
      <Empty
        description="Group expenses for trips, events, or larger plans."
        title="No projects yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {projects.map((project) => (
        <div
          className="border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5"
          key={project.id}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">{project.name}</h2>
                <Badge>{PROJECT_STATUS_LABELS[project.summary.status]}</Badge>
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                {project.start_date
                  ? formatDate(project.start_date)
                  : "No start"}
                {" - "}
                {project.end_date ? formatDate(project.end_date) : "No end"}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 md:justify-end">
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(project.summary.spent)}
                  {project.budget ? ` / ${formatCurrency(project.budget)}` : ""}
                </p>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {project.summary.remaining === null
                    ? "No budget"
                    : project.summary.remaining >= 0
                      ? `${formatCurrency(project.summary.remaining)} left`
                      : `${formatCurrency(Math.abs(project.summary.remaining))} over`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="View project"
                    href={`/planning/projects/${project.id}`}
                  >
                    <EyeIcon />
                  </Link>
                </Button>
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="Edit project"
                    href={`/planning?section=projects&project=${project.id}`}
                  >
                    <PencilIcon />
                  </Link>
                </Button>
                <OfflineActionForm
                  action={setProjectActiveAction}
                  actionName="setProjectActiveAction"
                  invalidateKeys={[["projects"]]}
                  store="projects"
                >
                  <input name="id" type="hidden" value={project.id} />
                  <input
                    name="isActive"
                    type="hidden"
                    value={project.is_active ? "false" : "true"}
                  />
                  <Button
                    aria-label={
                      project.is_active ? "Archive project" : "Resume project"
                    }
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    {project.is_active ? <ArchiveIcon /> : <RotateCcwIcon />}
                  </Button>
                </OfflineActionForm>
                <OfflineActionForm
                  action={deleteProjectAction}
                  actionName="deleteProjectAction"
                  confirmMessage={`Delete the project ${project.name}? Its transactions are not deleted.`}
                  invalidateKeys={[["projects"]]}
                  store="projects"
                >
                  <input name="id" type="hidden" value={project.id} />
                  <Button
                    aria-label="Delete project"
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    <Trash2Icon />
                  </Button>
                </OfflineActionForm>
              </div>
            </div>
          </div>
          {project.summary.displayPercent !== null ? (
            <div className="bg-muted mt-4 h-2 overflow-hidden rounded-full">
              <div
                aria-label={`${Math.round(project.summary.percentUsed ?? 0)}% spent`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(project.summary.displayPercent)}
                className="bg-primary h-full rounded-full"
                role="progressbar"
                style={{ width: `${project.summary.displayPercent}%` }}
              />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
