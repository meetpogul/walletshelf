import type { ProjectRepository } from "../ports";

export class SetProjectActiveUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(projectId: string, isActive: boolean) {
    return this.repository.setActive(projectId, isActive);
  }
}
