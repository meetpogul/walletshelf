import { ChoiceChips } from "@/components/ui/choice-chips";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatCurrency } from "@/features/transactions/domain/format";

import { DateField } from "./date-field";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { TransactionType } from "@/features/transactions/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Project } from "@/features/projects/domain/types";
import type { UseFormReturn } from "react-hook-form";

type TransactionFormFieldsProps = {
  form: UseFormReturn<TransactionFormValues>;
  errors: Partial<Record<string, string>>;
  values: {
    type: TransactionType;
    accountId: string;
    toAccountId: string;
    categoryId: string;
    date: string;
  };
  accounts: Account[];
  categories: Category[];
  goals: Goal[];
  projects: Project[];
  detailsOpen: boolean;
  onTyping: () => void;
};

const ACCOUNT_LABELS: Record<TransactionType, string> = {
  expense: "Paid from",
  income: "Received in",
  transfer: "From",
};

export function TransactionFormFields({
  form,
  errors,
  values,
  accounts,
  categories,
  goals,
  projects,
  detailsOpen,
  onTyping,
}: TransactionFormFieldsProps) {
  const { type } = values;
  const accountChoices = accounts.map((account) => ({
    id: account.id,
    label: account.name,
    detail: formatCurrency(account.balance),
  }));
  const categoryChoices = categories.map((category) => ({
    id: category.id,
    label: category.name,
    icon: category.icon,
  }));

  return (
    <>
      <ChoiceChips
        choices={accountChoices}
        error={errors.account_id}
        legend={ACCOUNT_LABELS[type]}
        registration={form.register("account_id")}
        selected={values.accountId}
      />

      {type === "transfer" ? (
        accounts.length > 1 ? (
          <ChoiceChips
            choices={accountChoices.filter((a) => a.id !== values.accountId)}
            error={errors.to_account_id}
            legend="To"
            registration={form.register("to_account_id")}
            selected={values.toAccountId}
          />
        ) : (
          <p className="text-muted-foreground text-sm">
            Add a second account, such as a wallet, to move money between them.
          </p>
        )
      ) : null}

      {type === "transfer" ? null : (
        <ChoiceChips
          choices={
            type === "income"
              ? [...categoryChoices, { id: "", label: "None" }]
              : categoryChoices
          }
          error={errors.category_id}
          layout="grid"
          legend="Category"
          limit={8}
          registration={form.register("category_id")}
          selected={values.categoryId}
        />
      )}

      <DateField error={errors.date} form={form} value={values.date} />

      {type === "transfer" ? null : (
        <Input
          aria-label="Merchant"
          className="h-11 shrink-0 rounded-xl"
          id="merchant_name"
          placeholder={
            type === "income"
              ? "Received from (optional)"
              : "Paid to (optional)"
          }
          {...form.register("merchant_name")}
          onFocus={onTyping}
        />
      )}

      <details className="shrink-0" open={detailsOpen || undefined}>
        <summary className="text-primary flex min-h-11 cursor-pointer items-center text-sm font-semibold">
          More options
        </summary>
        <div className="flex flex-col gap-2 pt-1">
          <Input
            aria-label="Note"
            className="h-11 rounded-xl"
            id="note"
            placeholder="Note"
            {...form.register("note")}
            onFocus={onTyping}
          />
          {type === "income" && goals.length > 0 ? (
            <Select
              aria-label="Savings goal"
              className="h-11 rounded-xl"
              id="savings_goal_id"
              {...form.register("savings_goal_id")}
            >
              <option value="">No savings goal</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </Select>
          ) : null}
          {type === "expense" && projects.length > 0 ? (
            <Select
              aria-label="Project"
              className="h-11 rounded-xl"
              id="project_id"
              {...form.register("project_id")}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </details>
    </>
  );
}
