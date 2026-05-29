import { describe, expect, it } from "vitest";

import { CreateProjectUseCase } from "../use-cases/create-project.use-case";
import { DeleteProjectUseCase } from "../use-cases/delete-project.use-case";
import { SetProjectActiveUseCase } from "../use-cases/set-project-active.use-case";
import { UpdateProjectUseCase } from "../use-cases/update-project.use-case";

import type { ProjectRepository } from "../ports";
import type { ProjectInput } from "../../domain/project.schema";

class InMemoryProjectRepository implements ProjectRepository {
  calls: string[] = [];

  async create(input: ProjectInput & { userId: string }) {
    this.calls.push(`create:${input.userId}:${input.name}`);
  }

  async update(projectId: string, input: ProjectInput) {
    this.calls.push(`update:${projectId}:${input.name}`);
  }

  async delete(projectId: string) {
    this.calls.push(`delete:${projectId}`);
  }

  async setActive(projectId: string, isActive: boolean) {
    this.calls.push(`active:${projectId}:${String(isActive)}`);
  }
}

const input: ProjectInput = {
  budget: 10000,
  color: null,
  endDate: null,
  icon: null,
  isActive: true,
  name: "Trip",
  notes: null,
  startDate: null,
};

describe("project use cases", () => {
  it("delegates project mutations to the repository", async () => {
    const repository = new InMemoryProjectRepository();

    await new CreateProjectUseCase(repository).execute(input, "user-1");
    await new UpdateProjectUseCase(repository).execute("project-1", {
      ...input,
      name: "Home",
    });
    await new SetProjectActiveUseCase(repository).execute("project-1", false);
    await new DeleteProjectUseCase(repository).execute("project-1");

    expect(repository.calls).toEqual([
      "create:user-1:Trip",
      "update:project-1:Home",
      "active:project-1:false",
      "delete:project-1",
    ]);
  });
});
