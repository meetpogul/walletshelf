"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { MissingItem } from "@/components/ui/missing-item";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { ProjectDetail } from "@/features/projects/components/project-detail";
import { useProject } from "@/features/projects/hooks/use-projects";

export function ProjectDetailView({ id }: { id: string }) {
  const project = useProject(id);

  if (project.isLoading && !project.data) {
    return <PageSkeleton variant="detail" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <Button asChild className="w-fit" variant="ghost">
        <Link href="/planning?section=projects">
          <ArrowLeftIcon data-icon="inline-start" />
          Projects
        </Link>
      </Button>
      {project.data ? (
        <ProjectDetail project={project.data} />
      ) : (
        <MissingItem
          back="Back to projects"
          href="/planning?section=projects"
          noun="project"
        />
      )}
    </div>
  );
}
