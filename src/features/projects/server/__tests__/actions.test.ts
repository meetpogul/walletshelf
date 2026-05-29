import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createProjectAction,
  deleteProjectAction,
  setProjectActiveAction,
  updateProjectAction,
} from "../actions";

vi.unmock("@/features/projects/server/actions");

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
}));

const { mockCreate, mockDelete, mockSetActive, mockUpdate } = vi.hoisted(
  () => ({
    mockCreate: vi.fn(),
    mockDelete: vi.fn(),
    mockSetActive: vi.fn(),
    mockUpdate: vi.fn(),
  }),
);

vi.mock(
  "@/features/projects/application/use-cases/create-project.use-case",
  () => ({
    CreateProjectUseCase: class {
      execute = mockCreate;
    },
  }),
);

vi.mock(
  "@/features/projects/application/use-cases/update-project.use-case",
  () => ({
    UpdateProjectUseCase: class {
      execute = mockUpdate;
    },
  }),
);

vi.mock(
  "@/features/projects/application/use-cases/delete-project.use-case",
  () => ({
    DeleteProjectUseCase: class {
      execute = mockDelete;
    },
  }),
);

vi.mock(
  "@/features/projects/application/use-cases/set-project-active.use-case",
  () => ({
    SetProjectActiveUseCase: class {
      execute = mockSetActive;
    },
  }),
);

const initialState = { ok: false, message: "" };
const validFields = {
  budget: "20000",
  is_active: "on",
  name: "Goa trip",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("project server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates, creates, and handles create errors", async () => {
    await expect(
      createProjectAction(initialState, form({})),
    ).resolves.toMatchObject({ ok: false });
    expect(mockCreate).not.toHaveBeenCalled();

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createProjectAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Project saved.", ok: true });

    mockCreate.mockRejectedValueOnce(new Error("Create failed"));
    await expect(
      createProjectAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Create failed", ok: false });

    mockCreate.mockRejectedValueOnce("boom");
    await expect(
      createProjectAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Could not save.", ok: false });
  });

  it("validates, updates, and handles update errors", async () => {
    await expect(
      updateProjectAction(initialState, form(validFields)),
    ).resolves.toMatchObject({ message: "Missing project.", ok: false });

    await expect(
      updateProjectAction(initialState, form({ id: "project-1" })),
    ).resolves.toMatchObject({ ok: false });
    expect(mockUpdate).not.toHaveBeenCalled();

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateProjectAction(
        initialState,
        form({ id: "project-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Project updated.", ok: true });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateProjectAction(
        initialState,
        form({ id: "project-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockRejectedValueOnce("boom");
    await expect(
      updateProjectAction(
        initialState,
        form({ id: "project-1", ...validFields }),
      ),
    ).resolves.toMatchObject({ message: "Could not update.", ok: false });
  });

  it("deletes and toggles active with missing-id no-ops", async () => {
    await deleteProjectAction(form({}));
    await setProjectActiveAction(form({ isActive: "true" }));
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockSetActive).not.toHaveBeenCalled();

    await deleteProjectAction(form({ id: "project-1" }));
    await setProjectActiveAction(
      form({ id: "project-1", isActive: "false" }),
    );
    await setProjectActiveAction(form({ id: "project-1" }));
    expect(mockDelete).toHaveBeenCalledWith("project-1");
    expect(mockSetActive).toHaveBeenCalledWith("project-1", false);
  });
});
