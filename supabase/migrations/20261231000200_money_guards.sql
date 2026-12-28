-- Money rules that only the screen was keeping.

-- A cancellation sent twice (a lost reply, then a retry) refunded or charged
-- twice.
CREATE OR REPLACE FUNCTION public.cancel_subscription(p_subscription_id uuid, p_adjustment_type text DEFAULT 'none'::text, p_adjustment_amount numeric DEFAULT NULL::numeric, p_account_id uuid DEFAULT NULL::uuid, p_note text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  current_user_id uuid := (select auth.uid());
  subscription_row public.subscriptions%rowtype;
  adjustment_transaction_id uuid;
  transaction_type text;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into subscription_row
  from public.subscriptions
  where id = p_subscription_id
    and user_id = current_user_id
  for update;

  if subscription_row.id is null then
    raise exception 'Subscription not found';
  end if;

  -- The same cancellation arriving again: it is already done.
  if subscription_row.status = 'cancelled' then
    return null;
  end if;

  if p_adjustment_type not in ('none', 'refund', 'fee') then
    raise exception 'Invalid cancellation adjustment';
  end if;

  if p_adjustment_type <> 'none' then
    if p_account_id is null or coalesce(p_adjustment_amount, 0) <= 0 then
      raise exception 'Cancellation adjustment needs an account and amount';
    end if;

    transaction_type := case
      when p_adjustment_type = 'refund' then 'income'
      else 'expense'
    end;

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
      subscription_id,
      is_deleted
    )
    values (
      current_user_id,
      p_account_id,
      subscription_row.category_id,
      transaction_type,
      case when transaction_type = 'income' then 'credit' else 'debit' end,
      p_adjustment_amount,
      coalesce(p_note, subscription_row.name || ' cancellation'),
      subscription_row.name,
      (now() at time zone 'Asia/Kolkata')::date,
      false,
      null,
      subscription_row.id,
      false
    )
    returning id into adjustment_transaction_id;

    update public.accounts
    set balance = balance + case
      when transaction_type = 'income' then p_adjustment_amount
      else -p_adjustment_amount
    end
    where id = p_account_id
      and user_id = current_user_id;

    if not found then
      raise exception 'Cancellation account not found';
    end if;
  end if;

  update public.subscriptions
  set
    cancelled_at = now(),
    deleted_at = now(),
    is_active = false,
    is_deleted = true,
    status = 'cancelled'
  where id = subscription_row.id;

  return adjustment_transaction_id;
end;
$function$;

-- A schedule must not keep posting money to a deleted account, or after it was
-- cancelled. This covers confirming by hand and posting by itself.
create or replace function public.guard_scheduled_entry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.accounts
    where id = new.account_id and deleted_at is not null
  ) then
    raise exception
      'The account for this schedule was deleted. Choose another account first.';
  end if;

  if exists (
    select 1
    from public.scheduled_events event
    join public.recurring_rules rule on rule.id = event.recurring_rule_id
    where event.id = new.scheduled_event_id
      and (rule.is_deleted or rule.deleted_at is not null)
  ) then
    raise exception 'This schedule was cancelled.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_scheduled_entry on public.transactions;
create trigger guard_scheduled_entry
  before insert on public.transactions
  for each row
  when (new.scheduled_event_id is not null)
  execute function public.guard_scheduled_entry();

-- An instalment paid from the loan screen left its reminder open, so
-- confirming it, or posting it by itself, paid the same month again.
create or replace function public.close_paid_instalment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_event uuid;
begin
  select event.id into v_event
  from public.scheduled_events event
  join public.loans loan on loan.recurring_rule_id = event.recurring_rule_id
  where loan.id = new.loan_id
    and event.status in ('pending', 'overdue', 'rescheduled')
  order by event.due_date
  limit 1;

  if v_event is null then
    return new;
  end if;

  update public.scheduled_events
  set
    status = 'confirmed',
    transaction_id = new.transaction_id,
    posted_date = new.payment_date,
    actual_amount = new.total_amount,
    action_note = 'Paid from the loan'
  where id = v_event;

  -- So that deleting the entry reverses the reminder along with the payment.
  update public.transactions
  set scheduled_event_id = v_event
  where id = new.transaction_id;

  update public.notifications
  set is_read = true, read_at = now()
  where scheduled_event_id = v_event and not is_read;

  return new;
end;
$$;

drop trigger if exists close_paid_instalment on public.loan_payments;
-- Only payments recorded by hand keep the loan as it was before.
create trigger close_paid_instalment
  after insert on public.loan_payments
  for each row
  when (new.loan_before is not null and new.payment_type in ('emi', 'interest_only'))
  execute function public.close_paid_instalment();

-- A goal's saved figure was replaced by the total of its linked income, so what
-- had been typed in was lost at the first link. Keep the typed part apart.
alter table public.savings_goals
  add column if not exists opening_amount numeric(14, 2) not null default 0;

create or replace function public.keep_goal_opening()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.opening_amount := coalesce(new.current_amount, 0) - coalesce((
    select sum(amount) from public.transactions
    where savings_goal_id = new.id
      and type = 'income'
      and deleted_at is null
  ), 0);
  return new;
end;
$$;

update public.savings_goals as goal
set opening_amount = coalesce(goal.current_amount, 0) - coalesce((
  select sum(amount) from public.transactions
  where savings_goal_id = goal.id
    and type = 'income'
    and deleted_at is null
), 0);

drop trigger if exists keep_goal_opening on public.savings_goals;
create trigger keep_goal_opening
  before insert or update of current_amount on public.savings_goals
  for each row execute function public.keep_goal_opening();

create or replace function public.recalculate_savings_goal(p_goal_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_goal_id is null then
    return;
  end if;

  -- Lock the goal first so two writers cannot each miss the other's row.
  perform 1 from public.savings_goals where id = p_goal_id for no key update;

  update public.savings_goals as g
  set current_amount = g.opening_amount + t.total,
      is_achieved = g.opening_amount + t.total >= coalesce(g.target_amount, 0)
  from (
    select coalesce(sum(amount), 0) as total
    from public.transactions
    where savings_goal_id = p_goal_id
      and type = 'income'
      and deleted_at is null
  ) as t
  where g.id = p_goal_id;
end;
$$;
