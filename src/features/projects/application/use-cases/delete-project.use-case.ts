import type { ProjectRepository } from "../ports";

export class DeleteProjectUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(projectId: string) {
    return this.repository.delete(projectId);
  }
}
