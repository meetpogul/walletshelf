import { z } from "zod";

import { CreateTransactionUseCase } from "@/features/transactions/application/use-cases/create-transaction.use-case";
import { DeleteTransactionUseCase } from "@/features/transactions/application/use-cases/delete-transaction.use-case";
import { UpdateTransactionUseCase } from "@/features/transactions/application/use-cases/update-transaction.use-case";
import {
  SupabaseTransactionRepository,
  TransactionWriteError,
} from "@/features/transactions/infrastructure/supabase-transaction.repository";
import { friendlyMessage } from "@/shared/application/friendly-message";
import {
  revalidateFinancePaths,
  revalidatePlanningDetailPaths,
} from "@/shared/application/revalidation";
import { runAsEditFrom } from "@/platform/supabase/edit-context";

import { validateTransactionForm } from "../domain/validation";

import type {
  TransactionChange,
  TransactionChangeResult,
} from "../domain/change";
import type { createClient } from "@/platform/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;
type Links = {
  goalIds: Array<string | null>;
  projectIds: Array<string | null>;
};

const uuid = z.uuid();

const adjustmentSchema = z.object({
  account_id: z.uuid(),
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive().multipleOf(0.01),
  date: z.iso.date(),
});

export async function applyTransactionChange(
  supabase: SupabaseClient,
  userId: string,
  change: TransactionChange,
): Promise<TransactionChangeResult> {
  const store = new SupabaseTransactionRepository(supabase);

  try {
    const outcome = await runAsEditFrom(change.ageMs ?? 0, () =>
      change.action === "deleteTransactionAction"
        ? remove(store, change)
        : save(store, userId, change),
    );
    if (outcome.skipped) {
      return { id: change.id, status: "skipped", reason: outcome.skipped };
    }

    revalidateFinancePaths();
    revalidatePlanningDetailPaths(outcome.result);

    return { id: change.id, status: "applied" };
  } catch (error) {
    if (error instanceof RejectedChange) {
      return { id: change.id, status: "rejected", error: error.message };
    }

    if (error instanceof TransactionWriteError && error.permanent) {
      return {
        id: change.id,
        status: "rejected",
        error: friendlyMessage(error.message),
      };
    }

    console.error("Could not apply a queued change:", error);

    return {
      id: change.id,
      status: "retry",
      error: "The server could not save this yet.",
    };
  }
}

class RejectedChange extends Error {}

async function save(
  store: SupabaseTransactionRepository,
  userId: string,
  change: TransactionChange,
): Promise<Links> {
  // A balance correction has no category, so it does not go through the form.
  if (
    change.action === "createTransactionAction" &&
    change.payload.is_adjustment === "true"
  ) {
    const adjustment = adjustmentSchema.safeParse(change.payload);
    if (!adjustment.success) {
      throw new RejectedChange("This balance correction could not be read.");
    }
    await store.createAdjustment({
      id: requireId(change.payload.client_id || change.id),
      ...adjustment.data,
    });

    return { goalIds: [], projectIds: [] };
  }

  const formData = new FormData();
  for (const [key, value] of Object.entries(change.payload)) {
    formData.set(key, value);
  }

  const parsed = validateTransactionForm(formData);
  if (!parsed.ok) {
    const fields = Object.values(parsed.state.fieldErrors ?? {}).flat();
    throw new RejectedChange(fields[0] ?? parsed.state.message);
  }

  const links: Links = {
    goalIds: [parsed.data.savingsGoalId],
    projectIds: [parsed.data.projectId],
  };

  if (change.action === "createTransactionAction") {
    const id = requireId(change.payload.client_id || change.id);
    await new CreateTransactionUseCase(store).execute(parsed.data, userId, id);

    return links;
  }

  const id = requireId(change.payload.id);
  const previous = await store.getTransaction(id);
  await new UpdateTransactionUseCase(store).execute(id, parsed.data, userId);

  return {
    goalIds: [...links.goalIds, previous.savings_goal_id ?? null],
    projectIds: [...links.projectIds, previous.project_id ?? null],
  };
}

async function remove(
  store: SupabaseTransactionRepository,
  change: TransactionChange,
): Promise<Links> {
  const id = requireId(change.payload.id);
  let previous;

  try {
    previous = await store.getTransaction(id);
  } catch (error) {
    // Nothing to delete for this user, so the change is already in effect.
    if (error instanceof TransactionWriteError && error.permanent) {
      return { goalIds: [], projectIds: [] };
    }
    throw error;
  }

  await new DeleteTransactionUseCase(store).execute(id);

  return {
    goalIds: [previous.savings_goal_id ?? null],
    projectIds: [previous.project_id ?? null],
  };
}

function requireId(value: string | undefined) {
  const id = uuid.safeParse(value);
  if (!id.success) {
    throw new RejectedChange("This change has no valid record id.");
  }

  return id.data;
}
