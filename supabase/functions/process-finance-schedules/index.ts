import { GoogleAuth } from "npm:google-auth-library@9";
import { createClient } from "npm:@supabase/supabase-js@2";

type Rule = {
  id: string;
  user_id: string;
  next_due_date: string;
  end_date: string | null;
  frequency: string;
  custom_interval_days: number | null;
  name: string;
  amount: number | null;
  amount_type: "fixed" | "variable";
  ledger_action: "auto_post" | "manual_approval" | "none";
  schedule_kind:
    | "standard"
    | "loan"
    | "debt"
    | "subscription"
    | "notification_only";
  linked_entity_type:
    | "loan"
    | "debt"
    | "subscription"
    | "recurring_rule"
    | null;
  linked_entity_id: string | null;
  notification_message: string | null;
};

const jsonHeaders = { "content-type": "application/json" };

Deno.serve(async (request) => {
  try {
    authorizeCron(request);
    const supabase = createClient(
      requiredEnv("SUPABASE_URL"),
      requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false } },
    );
    const today = istDateKey();
    const trials = await createTrialEndNotifications(supabase, today);
    const generated = await generateOccurrences(supabase, today);
    const overdue = await markOverdue(supabase, today);
    const autoPosted = await autoPost(supabase, today);
    const delivery = await deliverPendingNotifications(supabase);

    return new Response(
      JSON.stringify({
        autoPosted,
        delivery,
        generated,
        overdue,
        today,
        trials,
      }),
      { headers: jsonHeaders },
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Scheduler failed.",
      }),
      { headers: jsonHeaders, status: 500 },
    );
  }
});

async function createTrialEndNotifications(
  supabase: ReturnType<typeof createClient>,
  today: string,
) {
  const { data, error } = await supabase.rpc("create_due_trial_notifications", {
    p_today: today,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

function authorizeCron(request: Request) {
  const expected = requiredEnv("CRON_SECRET");

  if (request.headers.get("x-cron-secret") !== expected) {
    throw new Error("Unauthorized scheduler request.");
  }
}

async function generateOccurrences(
  supabase: ReturnType<typeof createClient>,
  today: string,
) {
  const { data, error } = await supabase
    .from("recurring_rules")
    .select(
      "id,user_id,next_due_date,end_date,frequency,custom_interval_days,name,amount,amount_type,ledger_action,schedule_kind,linked_entity_type,linked_entity_id,notification_message",
    )
    .eq("is_active", true)
    .eq("is_deleted", false)
    .lte("next_due_date", today)
    .order("next_due_date");
  if (error) throw error;

  let created = 0;
  let duplicates = 0;
  const failures: Array<{ ruleId: string; message: string }> = [];

  // One schedule that cannot run must not stop everyone else's.
  const generate = async (rule: Rule) => {
    let dueDate = rule.next_due_date;
    let active = true;
    let guard = 0;

    while (active && dueDate <= today) {
      const idempotencyKey = `${rule.id}::${dueDate}`;
      const { data: event, error: eventError } = await supabase
        .from("scheduled_events")
        .upsert(
          {
            due_date: dueDate,
            idempotency_key: idempotencyKey,
            recurring_rule_id: rule.id,
            user_id: rule.user_id,
          },
          { ignoreDuplicates: true, onConflict: "idempotency_key" },
        )
        .select("id")
        .maybeSingle();
      // A rescheduled event can already sit on this date.
      if (eventError?.code === "23505") {
        duplicates += 1;
        dueDate = advanceDate(rule, dueDate);
        active = !rule.end_date || dueDate <= rule.end_date;
        continue;
      }
      if (eventError) throw eventError;

      const eventId =
        event?.id ?? (await findEventId(supabase, idempotencyKey));
      if (event) created += 1;
      else duplicates += 1;

      const copy = notificationCopy(
        await ruleWithEffectiveAmount(supabase, rule, dueDate),
        dueDate,
      );
      const { error: notificationError } = await supabase
        .from("notifications")
        .upsert(
          {
            body: copy.body,
            related_entity_id: rule.linked_entity_id,
            related_entity_type: rule.linked_entity_type,
            scheduled_event_id: eventId,
            title: copy.title,
            type: copy.type,
            user_id: rule.user_id,
          },
          { ignoreDuplicates: true, onConflict: "scheduled_event_id,type" },
        );
      if (notificationError) throw notificationError;

      dueDate = advanceDate(rule, dueDate);
      active = !rule.end_date || dueDate <= rule.end_date;
      guard += 1;
      if (guard > 5000) {
        throw new Error(`Schedule ${rule.id} exceeded catch-up limit.`);
      }
    }

    const { error: updateError } = await supabase
      .from("recurring_rules")
      .update({ is_active: active, next_due_date: dueDate })
      .eq("id", rule.id);
    if (updateError) throw updateError;
  };

  for (const rule of (data ?? []) as Rule[]) {
    try {
      await generate(rule);
    } catch (error) {
      failures.push({ message: errorMessage(error), ruleId: rule.id });
    }
  }

  return { created, duplicates, failures, rules: data?.length ?? 0 };
}

function errorMessage(error: unknown) {
  return (error as { message?: string })?.message ?? "Unknown error.";
}

async function ruleWithEffectiveAmount(
  supabase: ReturnType<typeof createClient>,
  rule: Rule,
  dueDate: string,
) {
  if (rule.schedule_kind !== "loan" || !rule.linked_entity_id) {
    return rule;
  }

  const { data, error } = await supabase
    .from("loans")
    .select("informal_mode,outstanding_amount,end_date")
    .eq("id", rule.linked_entity_id)
    .maybeSingle();
  if (error) throw error;

  return data?.informal_mode === "interest_only"
    ? {
        ...rule,
        amount:
          dueDate >= String(data.end_date)
            ? Number(data.outstanding_amount)
            : rule.amount,
      }
    : rule;
}

async function markOverdue(
  supabase: ReturnType<typeof createClient>,
  today: string,
) {
  const { data, error } = await supabase
    .from("scheduled_events")
    .select(
      "id,user_id,due_date,recurring_rules(name,amount,linked_entity_type,linked_entity_id)",
    )
    .eq("status", "pending")
    .lt("due_date", today)
    .limit(1000);
  if (error) throw error;

  for (const event of data ?? []) {
    const rule = Array.isArray(event.recurring_rules)
      ? event.recurring_rules[0]
      : event.recurring_rules;
    const { error: updateError } = await supabase
      .from("scheduled_events")
      .update({ status: "overdue" })
      .eq("id", event.id)
      .eq("status", "pending");
    if (updateError) throw updateError;

    const amount = rule?.amount
      ? ` of INR ${Number(rule.amount).toLocaleString("en-IN")}`
      : "";
    const { error: notificationError } = await supabase
      .from("notifications")
      .upsert(
        {
          body: `${rule?.name ?? "Scheduled item"}${amount} from ${event.due_date} still needs your attention.`,
          related_entity_id: rule?.linked_entity_id ?? null,
          related_entity_type: rule?.linked_entity_type ?? null,
          scheduled_event_id: event.id,
          title: `Overdue - ${rule?.name ?? "scheduled item"}`,
          type: "overdue",
          user_id: event.user_id,
        },
        { ignoreDuplicates: true, onConflict: "scheduled_event_id,type" },
      );
    if (notificationError) throw notificationError;
  }

  return data?.length ?? 0;
}

async function autoPost(
  supabase: ReturnType<typeof createClient>,
  today: string,
) {
  const { data, error } = await supabase
    .from("scheduled_events")
    .select(
      "id,user_id,due_date,recurring_rules!inner(ledger_action,is_deleted)",
    )
    .in("status", ["pending", "overdue", "rescheduled"])
    .lte("due_date", today)
    .eq("recurring_rules.ledger_action", "auto_post")
    // Cancelled schedules stay cancelled.
    .eq("recurring_rules.is_deleted", false)
    .limit(1000);
  if (error) throw error;

  let posted = 0;
  const failures: Array<{ eventId: string; message: string }> = [];
  for (const event of data ?? []) {
    const { data: result, error: confirmError } = await supabase.rpc(
      "confirm_scheduled_event",
      {
        p_actual_amount: null,
        p_event_id: event.id,
        p_note: "Auto-posted by Finance scheduler.",
        p_posted_date: event.due_date,
        p_user_id: event.user_id,
      },
    );
    if (confirmError) {
      failures.push({ eventId: event.id, message: confirmError.message });
    } else if (result?.[0]?.result_status === "confirmed") {
      posted += 1;
    }
  }

  return { failures, posted, scanned: data?.length ?? 0 };
}

async function deliverPendingNotifications(
  supabase: ReturnType<typeof createClient>,
) {
  const { data, error } = await supabase
    .from("notifications")
    .select("id,user_id,title,body,scheduled_event_id")
    .eq("status", "pending")
    .limit(500);
  if (error) throw error;

  // Phone alerts are optional. Without them the alerts still show in the app.
  if (!Deno.env.get("FIREBASE_PROJECT_ID")) {
    return { failed: 0, sent: 0, skipped: data?.length ?? 0 };
  }

  const accessToken = data?.length ? await firebaseAccessToken() : null;
  let failed = 0;
  let sent = 0;

  for (const notification of data ?? []) {
    const { data: tokens, error: tokenError } = await supabase
      .from("device_tokens")
      .select("id,fcm_token")
      .eq("user_id", notification.user_id)
      .eq("is_active", true);
    if (tokenError) throw tokenError;

    let accepted = false;
    for (const token of tokens ?? []) {
      const response = await fetch(
        `https://fcm.googleapis.com/v1/projects/${requiredEnv("FIREBASE_PROJECT_ID")}/messages:send`,
        {
          body: JSON.stringify({
            message: {
              data: {
                scheduledEventId: notification.scheduled_event_id ?? "",
                url: "/advanced-finance?section=schedules",
              },
              notification: {
                body: notification.body,
                title: notification.title,
              },
              token: token.fcm_token,
              webpush: {
                fcm_options: {
                  link: "/advanced-finance?section=schedules",
                },
              },
            },
          }),
          headers: {
            authorization: `Bearer ${accessToken}`,
            "content-type": "application/json",
          },
          method: "POST",
        },
      );

      if (response.ok) {
        accepted = true;
        continue;
      }

      const body = await response.text();
      if (
        response.status === 404 ||
        body.includes("UNREGISTERED") ||
        body.includes("INVALID_ARGUMENT")
      ) {
        await supabase
          .from("device_tokens")
          .update({ is_active: false })
          .eq("id", token.id);
      }
    }

    const status = accepted ? "sent" : "failed";
    const { error: statusError } = await supabase
      .from("notifications")
      .update({ status })
      .eq("id", notification.id);
    if (statusError) throw statusError;
    if (accepted) {
      sent += 1;
    } else {
      failed += 1;
    }
  }

  return { failed, sent };
}

async function firebaseAccessToken() {
  const auth = new GoogleAuth({
    credentials: {
      client_email: requiredEnv("FIREBASE_CLIENT_EMAIL"),
      private_key: requiredEnv("FIREBASE_PRIVATE_KEY").replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });
  const token = await auth.getAccessToken();
  if (!token) throw new Error("Firebase access token unavailable.");
  return token;
}

async function findEventId(
  supabase: ReturnType<typeof createClient>,
  idempotencyKey: string,
) {
  const { data, error } = await supabase
    .from("scheduled_events")
    .select("id")
    .eq("idempotency_key", idempotencyKey)
    .single();
  if (error) throw error;
  return data.id;
}

function notificationCopy(rule: Rule, dueDate: string) {
  const type =
    rule.schedule_kind === "loan"
      ? "loan_emi"
      : rule.schedule_kind === "debt"
        ? "debt_repayment"
        : rule.schedule_kind === "subscription"
          ? "subscription_renewal"
          : rule.ledger_action === "none"
            ? "info"
            : "recurring_bill";
  return {
    body:
      rule.notification_message ??
      `${rule.name} is scheduled for ${dueDate}. Open Finance to review it.`,
    title:
      type === "loan_emi"
        ? `${rule.name} EMI due`
        : type === "debt_repayment"
          ? `${rule.name} repayment due`
          : type === "subscription_renewal"
            ? `${rule.name} renewal due`
            : rule.name,
    type,
  };
}

function advanceDate(rule: Rule, dueDate: string) {
  const date = new Date(`${dueDate}T00:00:00.000Z`);
  if (rule.frequency === "daily") date.setUTCDate(date.getUTCDate() + 1);
  else if (rule.frequency === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  else if (rule.frequency === "biweekly")
    date.setUTCDate(date.getUTCDate() + 14);
  else if (rule.frequency === "custom")
    date.setUTCDate(date.getUTCDate() + (rule.custom_interval_days ?? 1));
  else {
    const months =
      rule.frequency === "quarterly" ? 3 : rule.frequency === "yearly" ? 12 : 1;
    const originalDay = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const lastDay = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
    ).getUTCDate();
    date.setUTCDate(Math.min(originalDay, lastDay));
  }
  return date.toISOString().slice(0, 10);
}

function istDateKey() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function requiredEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing ${name}.`);
  return value;
}
