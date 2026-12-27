"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  WISHLIST_PRIORITIES,
  WISHLIST_PRIORITY_LABELS,
} from "@/features/wishlist/domain/constants";
import {
  wishlistFormSchema,
  type WishlistFormValues,
} from "@/features/wishlist/domain/wishlist.schema";
import {
  createWishlistItemAction,
  updateWishlistItemAction,
} from "@/features/wishlist/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Goal } from "@/features/goals/domain/types";
import type { WishlistItem } from "@/features/wishlist/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type WishlistFormProps = {
  goals: Goal[];
  item?: WishlistItem;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function WishlistForm({
  goals,
  item,
  formRef,
  isPending,
  state,
  submitFormData,
}: WishlistFormProps) {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<WishlistFormValues>({
    resolver: zodResolver(wishlistFormSchema, undefined, { raw: true }),
    defaultValues: {
      amount: item ? String(item.amount) : "",
      is_purchased: item?.is_purchased ?? false,
      name: item?.name ?? "",
      notes: item?.notes ?? "",
      priority: item?.priority ?? "medium",
      savings_goal_id: item?.savings_goal_id ?? "",
      target_date: item?.target_date ?? "",
      url: item?.url ?? "",
    },
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {item ? <input name="id" type="hidden" value={item.id} /> : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="wishlist_name"
        label="Item"
      >
        <Input
          id="wishlist_name"
          placeholder="MacBook, trip, course..."
          {...register("name")}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={errors.amount?.message ?? state.fieldErrors?.amount}
          htmlFor="wishlist_amount"
          label="Amount"
        >
          <Input
            id="wishlist_amount"
            inputMode="decimal"
            placeholder="75000"
            {...register("amount")}
          />
        </FormField>
        <FormField
          error={errors.target_date?.message ?? state.fieldErrors?.target_date}
          htmlFor="target_date"
          label="Target date"
        >
          <FormDateInput
            control={control}
            name="target_date"
            id="target_date"
          />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={errors.priority?.message ?? state.fieldErrors?.priority}
          htmlFor="priority"
          label="Priority"
        >
          <Select id="priority" {...register("priority")}>
            {WISHLIST_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {WISHLIST_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          error={
            errors.savings_goal_id?.message ??
            state.fieldErrors?.savings_goal_id
          }
          htmlFor="savings_goal_id"
          label="Linked goal"
        >
          <Select id="savings_goal_id" {...register("savings_goal_id")}>
            <option value="">No linked goal</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField
        error={errors.url?.message ?? state.fieldErrors?.url}
        htmlFor="wishlist_url"
        label="URL"
      >
        <Input
          id="wishlist_url"
          placeholder="https://..."
          {...register("url")}
        />
      </FormField>
      <FormField htmlFor="wishlist_notes" label="Notes">
        <Textarea
          id="wishlist_notes"
          placeholder="Optional"
          {...register("notes")}
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_purchased")}
        />
        Purchased
      </label>
      <ActionStatus state={state} />
      <Button disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : item ? "Update item" : "Save item"}
      </Button>
    </form>
  );
}

export function WishlistFormContainer({
  goals,
  item,
}: {
  goals: Goal[];
  item?: WishlistItem;
}) {
  const action = item ? updateWishlistItemAction : createWishlistItemAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: item
        ? "updateWishlistItemAction"
        : "createWishlistItemAction",
      invalidateKeys: [["wishlist"], ["goals"]],
      store: "wishlist",
    },
  );
  useActionInvalidation(state, [["wishlist"], ["goals"]]);

  return (
    <WishlistForm
      goals={goals}
      item={item}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
