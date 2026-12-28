"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  projectFormSchema,
  type ProjectFormValues,
} from "@/features/projects/domain/project.schema";
import {
  createProjectAction,
  updateProjectAction,
} from "@/features/projects/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Project } from "@/features/projects/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type ProjectFormProps = {
  project?: Project;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function ProjectForm({
  project,
  formRef,
  isPending,
  state,
  submitFormData,
}: ProjectFormProps) {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema, undefined, { raw: true }),
    defaultValues: {
      budget: project?.budget ? String(project.budget) : "",
      color: project?.color ?? "",
      end_date: project?.end_date ?? "",
      icon: project?.icon ?? "",
      is_active: project?.is_active ?? true,
      name: project?.name ?? "",
      notes: project?.notes ?? "",
      start_date: project?.start_date ?? "",
    },
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {project ? <input name="id" type="hidden" value={project.id} /> : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="project_name"
        label="Name"
      >
        <Input id="project_name" placeholder="Goa trip" {...register("name")} />
      </FormField>
      <FormField
        error={errors.budget?.message ?? state.fieldErrors?.budget}
        htmlFor="project_budget"
        label="Budget"
      >
        <Input
          id="project_budget"
          inputMode="decimal"
          placeholder="50000"
          {...register("budget")}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={errors.start_date?.message ?? state.fieldErrors?.start_date}
          htmlFor="project_start_date"
          label="Starts"
        >
          <FormDateInput
            control={control}
            name="start_date"
            id="project_start_date"
          />
        </FormField>
        <FormField
          error={errors.end_date?.message ?? state.fieldErrors?.end_date}
          htmlFor="project_end_date"
          label="Ends"
        >
          <FormDateInput
            control={control}
            name="end_date"
            id="project_end_date"
          />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField htmlFor="project_icon" label="Icon">
          <Input
            id="project_icon"
            placeholder="Optional"
            {...register("icon")}
          />
        </FormField>
        <FormField htmlFor="project_color" label="Color">
          <Input
            id="project_color"
            placeholder="Optional"
            {...register("color")}
          />
        </FormField>
      </div>
      <FormField htmlFor="project_notes" label="Notes">
        <Textarea
          id="project_notes"
          placeholder="Optional"
          {...register("notes")}
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_active")}
        />
        Active
      </label>
      <ActionStatus state={state} />
      <Button className="h-11 w-full" disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : project ? "Update project" : "Save project"}
      </Button>
    </form>
  );
}

export function ProjectFormContainer({ project }: { project?: Project }) {
  const action = project ? updateProjectAction : createProjectAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: project ? "updateProjectAction" : "createProjectAction",
      invalidateKeys: [["projects"]],
      store: "projects",
    },
  );
  useActionInvalidation(state, [["projects"]]);

  return (
    <ProjectForm
      project={project}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
