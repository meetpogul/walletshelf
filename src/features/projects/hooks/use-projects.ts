"use client";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { ProjectDetail } from "../domain/types";

export function useProjects() {
  return useIndexedListQuery({
    queryKey: ["projects"],
    store: "projects",
    url: "/api/projects",
  });
}

export function useProject(id: string) {
  return useIndexedDetailQuery<ProjectDetail, "projects">({
    id,
    queryKey: ["projects", id],
    store: "projects",
    url: `/api/projects/${id}`,
  });
}
