import { ChoiceChips } from "@/components/ui/choice-chips";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CategoryIcon } from "@/features/categories/components/category-icon";
import { byCommonUse } from "@/features/categories/domain/category-icons";
import { formatCurrency } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import { DateField } from "./date-field";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { TransactionType } from "@/features/transactions/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Project } from "@/features/projects/domain/types";
import type { UseFormRegisterReturn, UseFormReturn } from "react-hook-form";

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
  categoryLimit?: number;
  // Which of the two screens is showing; left out, everything is on one.
  screen?: number;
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
  categoryLimit = 8,
  screen,
}: TransactionFormFieldsProps) {
  const { type } = values;
  const categoryChoices = byCommonUse(categories).map((category) => ({
    id: category.id,
    label: category.name,
    icon: <CategoryIcon icon={category.icon} name={category.name} />,
  }));

  const stepped = screen !== undefined;
  // Screens are hidden, not removed, so Save reads every field.
  const on = (index: number) =>
    stepped && screen !== index ? "hidden" : undefined;
  const merchant =
    type === "transfer" ? null : (
      <Input
        aria-label="Merchant"
        className="h-11 shrink-0 rounded-xl"
        id="merchant_name"
        placeholder={
          type === "income" ? "Received from (optional)" : "Paid to (optional)"
        }
        {...form.register("merchant_name")}
        onFocus={onTyping}
      />
    );

  return (
    <>
      <div className={on(0)}>
        <AccountSelect
          accounts={accounts}
          error={errors.account_id}
          label={ACCOUNT_LABELS[type]}
          registration={form.register("account_id")}
        />
      </div>

      {type === "transfer" ? (
        <div className={on(1)}>
          {accounts.length > 1 ? (
            <AccountSelect
              accounts={accounts.filter((a) => a.id !== values.accountId)}
              error={errors.to_account_id}
              label="To"
              registration={form.register("to_account_id")}
            />
          ) : (
            <p className="text-muted-foreground text-sm">
              Add a second account, such as a wallet, to move money between
              them.
            </p>
          )}
        </div>
      ) : (
        <div className={on(1)}>
          <ChoiceChips
            choices={
              type === "income"
                ? [...categoryChoices, { id: "", label: "None" }]
                : categoryChoices
            }
            error={errors.category_id}
            legend="Category"
            limit={categoryLimit}
            onPick={(id) =>
              form.setValue("category_id", id, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            registration={form.register("category_id")}
            selected={values.categoryId}
          />
        </div>
      )}

      <div className={on(0)}>
        <DateField
          error={errors.date}
          form={form}
          onFocus={onTyping}
          pickerOnly={stepped}
          value={values.date}
        />
      </div>

      {stepped ? null : merchant}

      <details
        className={cn("shrink-0", on(1))}
        open={detailsOpen || undefined}
      >
        <summary className="text-primary flex min-h-11 cursor-pointer items-center text-sm font-semibold">
          More options
        </summary>
        <div className="flex flex-col gap-2 pt-1">
          {stepped ? merchant : null}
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

function AccountSelect({
  label,
  accounts,
  error,
  registration,
}: {
  label: string;
  accounts: { id: string; name: string; balance: number }[];
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  const id = registration.name;

  return (
    <div>
      <label
        className="text-muted-foreground mb-1.5 block text-xs font-semibold"
        htmlFor={id}
      >
        {label}
      </label>
      <Select
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        className="h-11 min-w-0 rounded-xl font-medium"
        id={id}
        {...registration}
      >
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name} · {formatCurrency(account.balance)}
          </option>
        ))}
      </Select>
      {error ? (
        <p
          className="text-destructive mt-1 text-xs"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
