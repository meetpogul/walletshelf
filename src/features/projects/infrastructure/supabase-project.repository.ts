import type { createClient } from "@/platform/supabase/server";
import type { ProjectRepository } from "../application/ports";
import type { ProjectInput } from "../domain/project.schema";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseProjectRepository implements ProjectRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: ProjectInput & { userId: string }) {
    const { error } = await this.supabase.from("projects").insert({
      budget: input.budget,
      color: input.color,
      end_date: input.endDate,
      icon: input.icon,
      is_active: input.isActive,
      name: input.name,
      notes: input.notes,
      start_date: input.startDate,
      user_id: input.userId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(projectId: string, input: ProjectInput) {
    const { error } = await this.supabase
      .from("projects")
      .update({
        budget: input.budget,
        color: input.color,
        end_date: input.endDate,
        icon: input.icon,
        is_active: input.isActive,
        name: input.name,
        notes: input.notes,
        start_date: input.startDate,
      })
      .eq("id", projectId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(projectId: string) {
    const { error } = await this.supabase
      .from("projects")
      .delete()
      .eq("id", projectId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setActive(projectId: string, isActive: boolean) {
    const { error } = await this.supabase
      .from("projects")
      .update({ is_active: isActive })
      .eq("id", projectId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
