import type { ProjectInput } from "../domain/project.schema";

export type ProjectRepository = {
  create(input: ProjectInput & { userId: string }): Promise<void>;
  update(projectId: string, input: ProjectInput): Promise<void>;
  delete(projectId: string): Promise<void>;
  setActive(projectId: string, isActive: boolean): Promise<void>;
};
