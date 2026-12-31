"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";

import { CategoryIcon } from "@/features/categories/components/category-icon";
import {
  CATEGORY_ICON_KEYS,
  categoryIconKey,
} from "@/features/categories/domain/category-icons";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ActionStatus } from "@/components/ui/action-status";
import {
  categoryFormSchema,
  type CategoryFormValues,
} from "@/features/categories/domain/category.schema";
import {
  hasSameCategory,
  SAME_CATEGORY_MESSAGE,
} from "@/features/categories/domain/same-category";
import {
  createCategoryAction,
  updateCategoryAction,
} from "@/features/categories/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Category } from "@/features/categories/domain/types";

import type { RefObject } from "react";
import type { ActionState } from "@/lib/actions/state";

type CategoryFormProps = {
  category?: Category;
  others?: Category[];
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function CategoryForm({
  category,
  others = [],
  formRef,
  isPending,
  state,
  submitFormData,
}: CategoryFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
    setError,
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema, undefined, { raw: true }),
    defaultValues: {
      icon: category ? categoryIconKey(category.icon, category.name) : "other",
      name: category?.name ?? "",
      type: category?.type ?? "expense",
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((values) => {
        // Said here as well, so it is heard before anything is queued offline.
        const input = { name: String(values.name), type: values.type };
        if (hasSameCategory(others, input as Category, category?.id)) {
          setError("name", { message: SAME_CATEGORY_MESSAGE });
          return;
        }
        submitFormData();
      })}
      ref={formRef}
    >
      {category ? <input name="id" type="hidden" value={category.id} /> : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="name"
        label="Name"
      >
        <Input
          id="name"
          placeholder="Food & Dining"
          aria-invalid={!!(errors.name ?? state.fieldErrors?.name)}
          {...register("name")}
        />
      </FormField>
      <IconPicker registration={register("icon")} />
      <FormField
        error={errors.type?.message ?? state.fieldErrors?.type}
        htmlFor="type"
        label="Type"
      >
        <Select
          id="type"
          aria-invalid={!!(errors.type ?? state.fieldErrors?.type)}
          {...register("type")}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
          <option value="both">Both</option>
        </Select>
      </FormField>
      <ActionStatus state={state} />
      <Button disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending
          ? "Saving..."
          : category
            ? "Update category"
            : "Save category"}
      </Button>
    </form>
  );
}

function IconPicker({ registration }: { registration: UseFormRegisterReturn }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium">Icon</legend>
      <div className="grid grid-cols-7 gap-1 sm:grid-cols-8 sm:gap-1.5">
        {CATEGORY_ICON_KEYS.map((key) => (
          <label className="cursor-pointer" key={key} title={key}>
            <input
              {...registration}
              aria-label={key[0].toUpperCase() + key.slice(1)}
              className="peer sr-only"
              type="radio"
              value={key}
            />
            <span className="bg-muted peer-checked:bg-primary/15 peer-checked:ring-primary peer-focus-visible:ring-ring mx-auto flex size-10 items-center justify-center rounded-full peer-checked:ring-2 peer-focus-visible:ring-2">
              <CategoryIcon icon={key} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CategoryFormContainer({
  category,
  others,
}: {
  category?: Category;
  others?: Category[];
}) {
  const action = category ? updateCategoryAction : createCategoryAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: category ? "updateCategoryAction" : "createCategoryAction",
      invalidateKeys: [["categories"], ["transactions"]],
      store: "categories",
    },
  );
  useActionInvalidation(state, [["categories"], ["transactions"]]);

  return (
    <CategoryForm
      category={category}
      others={others}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
