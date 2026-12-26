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

function fromListRow(row: ProjectDetail): ProjectDetail {
  return row.transactions ? row : { ...row, partial: true, transactions: [] };
}

export function useProject(id: string) {
  return useIndexedDetailQuery<ProjectDetail, "projects">({
    fromCache: fromListRow,
    id,
    queryKey: ["projects", id],
    store: "projects",
    url: `/api/projects/${id}`,
  });
}
