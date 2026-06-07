-- Phase 10 backend hardening:
-- 1. Resolve overdue loan payments and configured penalties atomically.
-- 2. Claim trial-end notifications with row locks so concurrent workers
--    cannot create duplicates.

create or replace function public.confirm_loan_scheduled_event_with_penalty(
  p_event_id uuid,
  p_actual_amount numeric,
  p_posted_date date,
  p_note text,
  p_apply_penalty boolean,
  p_user_id uuid default null
)
returns table (
  result_status text,
  result_transaction_id uuid
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := coalesce((select auth.uid()), p_user_id);
  request_role text := (select auth.role());
  event_row public.scheduled_events%rowtype;
  rule_row public.recurring_rules%rowtype;
  loan_before public.loans%rowtype;
  loan_after public.loans%rowtype;
  confirmation record;
  penalty_value numeric(14, 2);
  penalty_transaction_id uuid;
  remaining_months integer;
  monthly_rate numeric;
  rate_factor numeric;
  recalculated_emi numeric(14, 2);
  recalculated_outstanding numeric(14, 2);
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if (select auth.uid()) is not null
    and p_user_id is not null
    and p_user_id <> (select auth.uid()) then
    raise exception 'Cannot confirm an event for another user';
  end if;

  if (select auth.uid()) is null
    and request_role <> 'service_role' then
    raise exception 'Service role required for delegated confirmation';
  end if;

  select *
  into event_row
  from public.scheduled_events
  where id = p_event_id
    and user_id = current_user_id
  for update;

  if event_row.id is null then
    raise exception 'Scheduled event not found';
  end if;

  if event_row.status not in ('pending', 'overdue', 'rescheduled') then
    return query
      select 'already_actioned'::text, event_row.transaction_id;
    return;
  end if;

  select *
  into rule_row
  from public.recurring_rules
  where id = event_row.recurring_rule_id
    and user_id = current_user_id;

  if rule_row.linked_entity_type <> 'loan' then
    raise exception 'Penalty confirmation is only available for loan events';
  end if;

  select *
  into loan_before
  from public.loans
  where id = rule_row.linked_entity_id
    and user_id = current_user_id
  for update;

  if loan_before.id is null then
    raise exception 'Linked loan not found';
  end if;

  if p_apply_penalty then
    if event_row.status <> 'overdue' and event_row.due_date >= current_date then
      raise exception 'Penalties can only be applied to overdue payments';
    end if;

    penalty_value := loan_before.penalty_amount;
    if loan_before.penalty_type is null or coalesce(penalty_value, 0) <= 0 then
      raise exception 'This loan does not have a configured penalty';
    end if;
  end if;

  select *
  into confirmation
  from public.confirm_scheduled_event(
    p_event_id,
    p_actual_amount,
    p_posted_date,
    p_note,
    p_user_id
  );

  if not p_apply_penalty
    or confirmation.result_status not in ('confirmed', 'confirmed_without_ledger') then
    return query
      select
        confirmation.result_status::text,
        confirmation.result_transaction_id::uuid;
    return;
  end if;

  select *
  into loan_after
  from public.loans
  where id = loan_before.id
    and user_id = current_user_id
  for update;

  if loan_before.penalty_type = 'flat_fee' then
    insert into public.transactions (
      user_id,
      account_id,
      category_id,
      type,
      direction,
      amount,
      note,
      merchant_name,
      date,
      is_recurring,
      recurring_id,
      loan_id,
      is_deleted
    )
    values (
      current_user_id,
      rule_row.account_id,
      rule_row.category_id,
      'expense',
      'debit',
      penalty_value,
      coalesce(p_note, loan_before.name || ' late fee'),
      loan_before.lender_name,
      p_posted_date,
      false,
      null,
      loan_before.id,
      false
    )
    returning id into penalty_transaction_id;

    update public.accounts
    set balance = balance - penalty_value
    where id = rule_row.account_id
      and user_id = current_user_id;

    if not found then
      raise exception 'Linked account not found for penalty';
    end if;
  else
    if coalesce(loan_after.outstanding_amount, 0) <= 0.01 then
      raise exception 'A compounding penalty cannot reopen a closed loan';
    end if;

    recalculated_outstanding :=
      round(loan_after.outstanding_amount + penalty_value, 2);
    remaining_months :=
      greatest(loan_after.tenure_months - loan_after.months_paid, 1);
    monthly_rate := loan_after.interest_rate / 1200;

    recalculated_emi := case
      when loan_after.informal_mode = 'interest_only'
        then round(
          greatest(recalculated_outstanding * monthly_rate, 0.01),
          2
        )
      when loan_after.interest_rate = 0
        then round(recalculated_outstanding / remaining_months, 2)
      when loan_after.interest_type = 'flat'
        then round(
          (
            recalculated_outstanding
            + (
              recalculated_outstanding
              * loan_after.interest_rate
              / 100
              * remaining_months
              / 12
            )
          ) / remaining_months,
          2
        )
      else null
    end;

    if recalculated_emi is null then
      rate_factor := power(1 + monthly_rate, remaining_months);
      recalculated_emi := round(
        recalculated_outstanding
        * monthly_rate
        * rate_factor
        / nullif(rate_factor - 1, 0),
        2
      );
    end if;

    update public.loans
    set
      emi_amount = recalculated_emi,
      outstanding_amount = recalculated_outstanding
    where id = loan_after.id;

    update public.recurring_rules
    set amount = recalculated_emi
    where id = rule_row.id;

    insert into public.loan_rate_history (
      loan_id,
      old_rate,
      new_rate,
      old_emi,
      new_emi,
      changed_at,
      notes
    )
    values (
      loan_after.id,
      loan_after.interest_rate,
      loan_after.interest_rate,
      loan_after.emi_amount,
      recalculated_emi,
      p_posted_date,
      'Penalty applied - compounding'
    );
  end if;

  return query
    select
      confirmation.result_status::text,
      confirmation.result_transaction_id::uuid;
end;
$$;

revoke all on function public.confirm_loan_scheduled_event_with_penalty(
  uuid, numeric, date, text, boolean, uuid
) from public, anon;
grant execute on function public.confirm_loan_scheduled_event_with_penalty(
  uuid, numeric, date, text, boolean, uuid
) to authenticated;
grant execute on function public.confirm_loan_scheduled_event_with_penalty(
  uuid, numeric, date, text, boolean, uuid
) to service_role;

create or replace function public.create_due_trial_notifications(
  p_today date
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  subscription_row public.subscriptions%rowtype;
  created_count integer := 0;
begin
  for subscription_row in
    select *
    from public.subscriptions
    where is_active
      and not is_deleted
      and trial_notified_at is null
      and trial_end_date is not null
      and trial_end_date <= p_today
    order by trial_end_date, id
    limit 1000
    for update skip locked
  loop
    update public.subscriptions
    set trial_notified_at = now()
    where id = subscription_row.id;

    insert into public.notifications (
      user_id,
      type,
      title,
      body,
      related_entity_type,
      related_entity_id
    )
    values (
      subscription_row.user_id,
      'info',
      subscription_row.name || ' trial ended',
      subscription_row.name
        || ' trial has ended. First billing of INR '
        || trim(to_char(subscription_row.amount, 'FM999999999999990.00'))
        || ' is scheduled for '
        || subscription_row.next_renewal_date::text
        || '.',
      'subscription',
      subscription_row.id
    );

    created_count := created_count + 1;
  end loop;

  return created_count;
end;
$$;

revoke all on function public.create_due_trial_notifications(date)
from public, anon, authenticated;
grant execute on function public.create_due_trial_notifications(date)
to service_role;
