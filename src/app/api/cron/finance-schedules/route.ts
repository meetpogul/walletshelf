import { NextResponse } from "next/server";

import {
  processFinanceSchedules,
  todayKey,
} from "@/features/scheduler/server/processor";
import { createServiceClient } from "@/platform/supabase/service";

// vercel.json calls this once a day. It turns every schedule that has come due
// into a reminder, marks the missed ones overdue, and posts the automatic ones.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  // Vercel sends this header on its own once CRON_SECRET is set. With no
  // secret the route stays shut.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return reply({ error: "Not allowed." }, 401);
  }

  const supabase = createServiceClient();
  if (!supabase) {
    console.error("Daily schedules: SUPABASE_SERVICE_ROLE_KEY is not set.");
    return reply({ error: "Not configured." }, 503);
  }

  try {
    const today = todayKey();
    const trials = await supabase.rpc("create_due_trial_notifications", {
      p_today: today,
    });
    if (trials.error) throw new Error(trials.error.message);

    const result = await processFinanceSchedules(supabase, today);
    const failures = [
      ...result.generated.failures,
      ...result.autoPosted.failures,
    ];
    if (failures.length > 0) {
      console.error("Daily schedules could not finish:", failures);
    }

    return reply({ today, trials: Number(trials.data ?? 0), ...result }, 200);
  } catch (error) {
    console.error("Daily schedules failed:", error);
    return reply({ error: "The daily job failed." }, 500);
  }
}

function reply(body: object, status: number) {
  return NextResponse.json(body, {
    headers: { "Cache-Control": "no-store" },
    status,
  });
}
