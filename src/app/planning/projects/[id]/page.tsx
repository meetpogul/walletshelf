import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { ProjectDetailView } from "./project-detail-view";

export const metadata: Metadata = {
  title: "Project Detail",
  description: "Review project spending and related transactions.",
};

type ProjectDetailPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <ProjectDetailView id={id} />
    </AppShell>
  );
}
