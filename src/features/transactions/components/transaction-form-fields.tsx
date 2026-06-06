import * as React from "react";
import { CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ActionStatus } from "@/components/ui/action-status";
import { Combobox } from "@/components/ui/combobox";
import { Keypad, evaluateExpression } from "@/components/ui/keypad";
import { todayInputValue } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";
import type {
  UseFormRegister,
  UseFormSetValue,
  UseFormHandleSubmit,
  Control,
  FieldErrors,
} from "react-hook-form";
import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Project } from "@/features/projects/domain/types";
import type {
  Transaction,
  TransactionType,
} from "@/features/transactions/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

export type TransactionFormFieldsProps = {
  register: UseFormRegister<TransactionFormValues>;
  setValue: UseFormSetValue<TransactionFormValues>;
  errors: FieldErrors<TransactionFormValues>;
  control: Control<TransactionFormValues>;
  accounts: Account[];
  categories: Category[];
  goals: Goal[];
  projects: Project[];
  transaction?: Transaction;
  isPending: boolean;
  state: ActionState;
  showKeypad: boolean;
  setShowKeypad: React.Dispatch<React.SetStateAction<boolean>>;
  type: TransactionType;
  amount: string;
  accountId: string;
  categoryId: string;
  dateVal: string;
  projectId: string;
  savingsGoalId: string;
  visibleCategories: Category[];
  yesterdayInputValue: () => string;
  mobileSavingsGoals: { id: string; name: string }[];
  mobileProjects: { id: string; name: string }[];
  handleSubmit: UseFormHandleSubmit<TransactionFormValues>;
  handleFormSubmit: (data: TransactionFormValues) => void;
  formRef: RefObject<HTMLFormElement | null>;
};

export function TransactionFormFields({
  register,
  setValue,
  errors,
  accounts,
  goals,
  projects,
  transaction,
  isPending,
  state,
  showKeypad,
  setShowKeypad,
  type,
  amount,
  accountId,
  categoryId,
  dateVal,
  projectId,
  savingsGoalId,
  visibleCategories,
  yesterdayInputValue,
  mobileSavingsGoals,
  mobileProjects,
  handleSubmit,
  handleFormSubmit,
  formRef,
}: TransactionFormFieldsProps) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(handleFormSubmit)}
      ref={formRef}
    >
      {transaction ? (
        <input name="id" type="hidden" value={transaction.id} />
      ) : null}
      <input type="hidden" {...register("type")} />

      <div className="bg-muted flex rounded-xl border p-1 select-none">
        {(["expense", "income"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={cn(
              "h-9 flex-1 rounded-lg text-sm font-semibold transition-all duration-100 active:scale-[0.98]",
              type === item
                ? "bg-background text-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() =>
              setValue("type", item, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            {item === "expense" ? "Expense" : "Income"}
          </button>
        ))}
      </div>

      <FormField
        error={errors.amount?.message ?? state.fieldErrors?.amount}
        htmlFor="amount"
        label="Amount"
      >
        <div className="flex flex-col gap-2">
          <div className="relative flex items-center">
            <Input
              autoFocus
              className="h-14 text-3xl font-bold tracking-tight text-teal-600 focus-visible:ring-teal-600/30 font-mono pr-12"
              id="amount"
              inputMode={showKeypad ? "none" : "decimal"}
              placeholder="0"
              aria-invalid={!!(errors.amount ?? state.fieldErrors?.amount)}
              {...register("amount", {
                onBlur: (e) => {
                  setValue("amount", evaluateExpression(e.target.value), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                },
              })}
            />
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowKeypad((prev) => !prev);
              }}
              className={cn(
                "absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-muted-foreground hover:text-foreground active:scale-95 transition-all cursor-pointer z-10",
                showKeypad && "text-teal-600 bg-teal-50 dark:bg-teal-950/30",
              )}
              title={showKeypad ? "Hide numeric keypad" : "Show numeric keypad"}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <rect width="16" height="20" x="4" y="2" rx="2" />
                <line x1="8" x2="16" y1="6" y2="6" />
                <line x1="16" x2="16" y1="14" y2="18" />
                <path d="M16 10h.01" />
                <path d="M12 10h.01" />
                <path d="M8 10h.01" />
                <path d="M12 14h.01" />
                <path d="M8 14h.01" />
                <path d="M12 18h.01" />
                <path d="M8 18h.01" />
              </svg>
            </button>
          </div>
          {showKeypad && (
            <Keypad
              value={String(amount)}
              onChange={(v) =>
                setValue("amount", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              onDone={() => setShowKeypad(false)}
              className="md:hidden shadow-sm"
            />
          )}
        </div>
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={errors.account_id?.message ?? state.fieldErrors?.account_id}
          htmlFor="account_id"
          label="Account"
        >
          <Select
            id="account_id"
            className="hidden md:inline-flex"
            aria-invalid={
              !!(errors.account_id ?? state.fieldErrors?.account_id)
            }
            {...register("account_id")}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <Combobox
            id="mobile_account_id"
            className="md:hidden"
            items={accounts.map((a) => ({
              id: a.id,
              name: a.name,
              detail: a.type.replace("_", " "),
            }))}
            value={String(accountId)}
            onChange={(v) =>
              setValue("account_id", v, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            placeholder="Select account..."
            title="Choose Account"
            aria-invalid={
              !!(errors.account_id ?? state.fieldErrors?.account_id)
            }
          />
        </FormField>

        <FormField
          error={errors.category_id?.message ?? state.fieldErrors?.category_id}
          htmlFor="category_id"
          label="Category"
        >
          <Select
            id="category_id"
            className="hidden md:inline-flex"
            aria-invalid={
              !!(errors.category_id ?? state.fieldErrors?.category_id)
            }
            {...register("category_id")}
          >
            {type === "income" ? <option value="">No category</option> : null}
            {visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon ? `${c.icon} ` : ""}
                {c.name}
              </option>
            ))}
          </Select>
          <Combobox
            id="mobile_category_id"
            className="md:hidden"
            items={React.useMemo(() => {
              const list = visibleCategories.map((c) => ({
                id: c.id,
                name: c.name,
                icon: c.icon ?? undefined,
              }));
              return type === "income"
                ? [{ id: "", name: "No category" }, ...list]
                : list;
            }, [visibleCategories, type])}
            value={String(categoryId)}
            onChange={(v) =>
              setValue("category_id", v, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            placeholder="Select category..."
            title="Choose Category"
            aria-invalid={
              !!(errors.category_id ?? state.fieldErrors?.category_id)
            }
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={errors.date?.message ?? state.fieldErrors?.date}
          htmlFor="date"
          label="Date"
        >
          <div className="flex flex-col">
            <div className="flex gap-1.5 mb-1.5 select-none w-full">
              <button
                type="button"
                className={cn(
                  "flex-1 py-1 text-[10px] font-semibold rounded-md border transition-all duration-100 active:scale-95",
                  dateVal === todayInputValue()
                    ? "bg-teal-600/10 border-teal-600 text-teal-600 font-bold"
                    : "bg-background text-muted-foreground border-border",
                )}
                onClick={() =>
                  setValue("date", todayInputValue(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                Today
              </button>
              <button
                type="button"
                className={cn(
                  "flex-1 py-1 text-[10px] font-semibold rounded-md border transition-all duration-100 active:scale-95",
                  dateVal === yesterdayInputValue()
                    ? "bg-teal-600/10 border-teal-600 text-teal-600 font-bold"
                    : "bg-background text-muted-foreground border-border",
                )}
                onClick={() =>
                  setValue("date", yesterdayInputValue(), {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                Yesterday
              </button>
            </div>
            <Input
              id="date"
              type="date"
              className="h-9 text-xs"
              aria-invalid={!!(errors.date ?? state.fieldErrors?.date)}
              {...register("date")}
            />
          </div>
        </FormField>

        <FormField htmlFor="merchant_name" label="Merchant">
          <Input
            id="merchant_name"
            className="h-9 text-xs"
            placeholder="e.g. Swiggy, Amazon"
            {...register("merchant_name")}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {type === "income" ? (
          <FormField htmlFor="savings_goal_id" label="Savings goal">
            <Select
              id="savings_goal_id"
              className="hidden md:inline-flex"
              {...register("savings_goal_id")}
            >
              <option value="">No linked goal</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
            <Combobox
              id="mobile_savings_goal_id"
              className="md:hidden"
              items={mobileSavingsGoals}
              value={String(savingsGoalId)}
              onChange={(v) =>
                setValue("savings_goal_id", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              placeholder="No linked goal"
              title="Link to Savings Goal"
            />
          </FormField>
        ) : (
          <FormField htmlFor="project_id" label="Project">
            <Select
              id="project_id"
              className="hidden md:inline-flex"
              {...register("project_id")}
            >
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Combobox
              id="mobile_project_id"
              className="md:hidden"
              items={mobileProjects}
              value={String(projectId)}
              onChange={(v) =>
                setValue("project_id", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              placeholder="No project"
              title="Link to Project"
            />
          </FormField>
        )}

        <FormField htmlFor="note" label="Note">
          <Input
            className="h-9 text-xs rounded-lg"
            id="note"
            placeholder="Optional notes"
            {...register("note")}
          />
        </FormField>
      </div>

      <ActionStatus state={state} />

      <Button
        disabled={isPending || accounts.length === 0}
        className="h-12 rounded-xl text-sm font-semibold active:scale-98 transition-transform"
      >
        <CheckIcon data-icon="inline-start" />
        {isPending
          ? "Saving..."
          : transaction
            ? "Update transaction"
            : "Save transaction"}
      </Button>
    </form>
  );
}
