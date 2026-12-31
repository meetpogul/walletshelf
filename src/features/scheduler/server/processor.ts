import { indiaDateKey } from "@/shared/domain/india-date";
import "server-only";

import { GenerateScheduledEventUseCase } from "../application/use-cases/generate-scheduled-event.use-case";
import {
  nextRuleStateAfterEvent,
  overdueNotificationCopy,
} from "../domain/schedule";
import { confirmScheduledEventRpc } from "../infrastructure/confirm-scheduled-event.rpc";
import { SupabaseSchedulerRepository } from "../infrastructure/supabase-scheduler.repository";
import {
  getDueAutoPostEvents,
  getDueSchedulerRules,
  getScheduledEvents,
} from "./queries";

import type { createClient } from "@/platform/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function generateDueScheduledEvents(
  supabase: SupabaseClient,
  dueOn = todayKey(),
) {
  const repository = new SupabaseSchedulerRepository(supabase);
  const useCase = new GenerateScheduledEventUseCase(repository);
  const rules = await getDueSchedulerRules(supabase, dueOn);
  let created = 0;
  let duplicate = 0;

  const failures: Array<{ ruleId: string; message: string }> = [];

  const generate = async (rule: (typeof rules)[number]) => {
    let cursor = rule.next_due_date;
    let isActive = rule.is_active;
    let occurrences = 0;

    while (isActive && cursor <= dueOn) {
      const result = await useCase.execute({
        ...rule,
        next_due_date: cursor,
      });

      if (result.status === "created") {
        created += 1;
      }

      if (result.status === "duplicate") {
        duplicate += 1;
      }

      const nextState = nextRuleStateAfterEvent(rule, cursor);
      cursor = nextState.nextDueDate;
      isActive = nextState.isActive;
      occurrences += 1;

      if (occurrences > 5000) {
        throw new Error(`Schedule ${rule.id} exceeded the catch-up limit.`);
      }
    }

    await repository.updateRuleExecutionState(rule.id, {
      isActive,
      nextDueDate: cursor,
    });
  };

  // One schedule that cannot run must not stop everyone else's.
  for (const rule of rules) {
    try {
      await generate(rule);
    } catch (error) {
      failures.push({ message: errorMessage(error), ruleId: rule.id });
    }
  }

  return {
    created,
    duplicate,
    failures,
    scanned: rules.length,
  };
}

// A bill saved on its due day gets its pay buttons now, not after tonight's run.
// The save has already happened, so a failure here is only logged.
export async function listDueAfterSave(supabase: SupabaseClient) {
  try {
    await generateDueScheduledEvents(supabase);
  } catch (error) {
    console.error("Could not list what is due:", error);
  }
}

export async function markOverdueScheduledEvents(
  supabase: SupabaseClient,
  dueOn = todayKey(),
) {
  const repository = new SupabaseSchedulerRepository(supabase);
  const events = await getScheduledEvents(supabase, {
    dueOn,
    limit: 1000,
    statuses: ["pending"],
  });
  let overdue = 0;

  for (const event of events) {
    if (event.due_date >= dueOn) {
      continue;
    }

    const { rule } = await repository.getScheduledEventWithRule(event.id);
    await repository.updateScheduledEvent(event.id, { status: "overdue" });
    const copy = overdueNotificationCopy(rule, event.due_date);
    await repository.insertNotification({
      body: copy.body,
      relatedEntityId: rule.linked_entity_id,
      relatedEntityType: rule.linked_entity_type,
      scheduledEventId: event.id,
      title: copy.title,
      type: "overdue",
      userId: rule.user_id,
    });
    overdue += 1;
  }

  return { overdue, scanned: events.length };
}

export async function processFinanceSchedules(
  supabase: SupabaseClient,
  dueOn = todayKey(),
) {
  const generated = await generateDueScheduledEvents(supabase, dueOn);
  // Post first: a bill that is about to be paid is not overdue.
  const autoPosted = await autoPostDueScheduledEvents(supabase, dueOn);
  const overdue = await markOverdueScheduledEvents(supabase, dueOn);

  return { autoPosted, generated, overdue };
}

export async function autoPostDueScheduledEvents(
  supabase: SupabaseClient,
  dueOn = todayKey(),
) {
  const events = await getDueAutoPostEvents(supabase, dueOn);
  let posted = 0;
  const failures: Array<{ eventId: string; message: string }> = [];

  for (const event of events) {
    try {
      const result = await confirmScheduledEventRpc(supabase, {
        actualAmount: null,
        applyPenalty: false,
        eventId: event.id,
        note: "Auto-posted by scheduler.",
        postedDate: event.due_date,
        userId: event.user_id,
      });

      if (result.status === "confirmed") {
        posted += 1;
      }
    } catch (error) {
      failures.push({ eventId: event.id, message: errorMessage(error) });
    }
  }

  return { failures, posted, scanned: events.length };
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error.";
}

export function todayKey() {
  return indiaDateKey();
}
