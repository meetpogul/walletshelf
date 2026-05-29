import type { ProjectInput } from "../../domain/project.schema";
import type { ProjectRepository } from "../ports";

export class UpdateProjectUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(projectId: string, input: ProjectInput) {
    return this.repository.update(projectId, input);
  }
}
