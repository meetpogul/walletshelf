import "server-only";

import { cache } from "react";

import { createClient } from "@/platform/supabase/server";
import { calculateProjectSpendSummary } from "../domain/spend";
import { projectFromRow } from "../infrastructure/project-row.mapper";

import type {
  Project,
  ProjectDetail,
  ProjectWithSummary,
} from "../domain/types";
import type { Transaction } from "@/features/transactions/domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const getProjects = cache(
  async (supabase: SupabaseClient): Promise<ProjectWithSummary[]> => {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const projects = (data ?? []).map(projectFromRow);
    const transactions = await getProjectTransactions(supabase);

    return projects.map((project: Project) => ({
      ...project,
      summary: calculateProjectSpendSummary(project, transactions),
    }));
  },
);

export async function getProjectById(
  supabase: SupabaseClient,
  projectId: string,
): Promise<ProjectDetail> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const project = projectFromRow(data);
  const transactions = await getProjectTransactions(supabase, project.id);

  return {
    ...project,
    summary: calculateProjectSpendSummary(project, transactions),
    transactions,
  };
}

async function getProjectTransactions(
  supabase: SupabaseClient,
  projectId?: string,
): Promise<Transaction[]> {
  let query = supabase
    .from("transactions")
    .select("*, accounts(id,name,type), categories(id,name,icon,type,color)")
    .eq("type", "expense")
    .is("deleted_at", null)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeTransaction);
}

function normalizeTransaction(
  transaction: Record<string, unknown>,
): Transaction {
  return {
    ...(transaction as Omit<Transaction, "amount">),
    amount: Number(transaction.amount ?? 0),
    project_id: transaction.project_id ? String(transaction.project_id) : null,
    savings_goal_id: transaction.savings_goal_id
      ? String(transaction.savings_goal_id)
      : null,
  };
}
