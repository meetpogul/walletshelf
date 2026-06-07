import { NextResponse } from "next/server";
import { z } from "zod";

import { SCHEDULED_EVENT_STATUSES } from "@/features/scheduler/domain/constants";
import { getScheduledEvents } from "@/features/scheduler/server/queries";
import {
  autoPostDueScheduledEvents,
  generateDueScheduledEvents,
  processFinanceSchedules,
  todayKey,
} from "@/features/scheduler/server/processor";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createClient } from "@/platform/supabase/server";

import type { ScheduledEventStatus } from "@/features/scheduler";

const schedulerPostSchema = z.object({
  action: z
    .enum(["process_due", "generate_due", "auto_post_due"])
    .default("process_due"),
  dueOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export function GET(request: Request) {
  const since = getSinceParam(request);
  const url = new URL(request.url);
  const dueOn = url.searchParams.get("dueOn") ?? undefined;
  const status = url.searchParams.get("status") ?? undefined;
  const statuses = isScheduledEventStatus(status) ? [status] : undefined;

  return supabaseJson(async (supabase) =>
    filterRowsSince(
      await getScheduledEvents(supabase, {
        dueOn,
        statuses,
      }),
      since,
    ),
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = schedulerPostSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid scheduler request." },
        {
          headers: { "Cache-Control": "no-store", Vary: "Cookie" },
          status: 400,
        },
      );
    }

    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const userId = authData.user?.id;

    if (authError || !userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        {
          headers: { "Cache-Control": "no-store", Vary: "Cookie" },
          status: 401,
        },
      );
    }

    const limit = checkRateLimit(userId);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many requests." },
        {
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(
              Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000)),
            ),
            Vary: "Cookie",
          },
          status: 429,
        },
      );
    }

    const dueOn = parsed.data.dueOn ?? todayKey();
    const result =
      parsed.data.action === "auto_post_due"
        ? await autoPostDueScheduledEvents(supabase, dueOn)
        : parsed.data.action === "generate_due"
          ? await generateDueScheduledEvents(supabase, dueOn)
          : await processFinanceSchedules(supabase, dueOn);

    return NextResponse.json(
      { dueOn, result },
      {
        headers: {
          "Cache-Control": "no-store",
          Vary: "Cookie",
          "X-RateLimit-Remaining": String(limit.remaining),
        },
      },
    );
  } catch (error) {
    console.error("Scheduler request failed:", error);

    return NextResponse.json(
      { error: "The scheduler request could not be completed." },
      {
        headers: { "Cache-Control": "no-store", Vary: "Cookie" },
        status: 500,
      },
    );
  }
}

function isScheduledEventStatus(
  status: string | undefined,
): status is ScheduledEventStatus {
  return SCHEDULED_EVENT_STATUSES.includes(status as ScheduledEventStatus);
}
