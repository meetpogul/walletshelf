"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { listDueAfterSave } from "@/features/scheduler/server/processor";
import { requestIdFrom } from "@/lib/actions/request-id";
import { actionError, actionSuccess } from "@/lib/actions/state";
import {
  revalidateFinancePaths,
  revalidateLoanDetailPaths,
} from "@/shared/application/revalidation";

import { CreateLoanUseCase } from "../application/use-cases/create-loan.use-case";
import { RecordLoanPaymentUseCase } from "../application/use-cases/record-loan-payment.use-case";
import { SetLoanActiveUseCase } from "../application/use-cases/set-loan-active.use-case";
import { untouchedFields } from "@/shared/domain/untouched-fields";

import { LOAN_MOVING_FIELDS } from "../application/ports";
import { UpdateLoanUseCase } from "../application/use-cases/update-loan.use-case";
import { SupabaseLoanRepository } from "../infrastructure/supabase-loan.repository";
import {
  validateLoanForm,
  validateLoanPaymentForm,
} from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createLoanAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateLoanForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateLoanUseCase(new SupabaseLoanRepository(supabase)).execute(
      parsed.data,
      userId,
    );
    await listDueAfterSave(supabase);
    revalidateFinancePaths();

    return actionSuccess("Loan saved.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateLoanAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateLoanForm(formData);

  if (!id) {
    return actionError("Missing loan.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateLoanUseCase(new SupabaseLoanRepository(supabase)).execute(
      id,
      parsed.data,
      untouchedFields(formData, LOAN_MOVING_FIELDS),
    );
    await listDueAfterSave(supabase);
    revalidateLoanPaths(id);

    return actionSuccess("Loan updated.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function setLoanActiveAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SetLoanActiveUseCase(new SupabaseLoanRepository(supabase)).execute(
    id,
    isActive,
  );
  revalidateLoanPaths(id);
}

export async function recordLoanPaymentAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const loanId = String(formData.get("loanId") ?? "");
  const parsed = validateLoanPaymentForm(formData);

  if (!loanId) {
    return actionError("Missing loan.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new RecordLoanPaymentUseCase(
      new SupabaseLoanRepository(supabase),
    ).execute(loanId, parsed.data, requestIdFrom(formData));
    revalidateLoanPaths(loanId);

    return actionSuccess("Payment recorded.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not record payment.",
    );
  }
}

function revalidateLoanPaths(loanId: string) {
  revalidateFinancePaths();
  revalidateLoanDetailPaths(loanId);
}
