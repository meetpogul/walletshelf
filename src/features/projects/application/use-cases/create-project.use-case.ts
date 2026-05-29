import type { ProjectInput } from "../../domain/project.schema";
import type { ProjectRepository } from "../ports";

export class CreateProjectUseCase {
  constructor(private readonly repository: ProjectRepository) {}

  execute(input: ProjectInput, userId: string) {
    return this.repository.create({ ...input, userId });
  }
}
