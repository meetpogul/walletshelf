import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Project Detail",
  description: "Review project spending and related transactions.",
};

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { ProjectDetail } from "@/features/projects/components/project-detail";
import { getProjectById } from "@/features/projects/server/queries";

type ProjectDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { id } = await params;
  const { supabase } = await getSupabaseAndUser();
  let project: Awaited<ReturnType<typeof getProjectById>>;

  try {
    project = await getProjectById(supabase, id);
  } catch {
    notFound();
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <Button asChild className="w-fit" variant="ghost">
          <Link href="/planning?section=projects">
            <ArrowLeftIcon data-icon="inline-start" />
            Projects
          </Link>
        </Button>
        <ProjectDetail project={project} />
      </div>
    </AppShell>
  );
}
