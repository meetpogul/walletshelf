-- When two devices change the same entry, the change made last wins, whichever
-- one arrives first. A deletion is final: undoing it could leave a loan or debt
-- disagreeing with the ledger.

alter table public.accounts add column if not exists edited_at timestamptz;
alter table public.budgets add column if not exists edited_at timestamptz;
alter table public.categories add column if not exists edited_at timestamptz;
alter table public.debts add column if not exists edited_at timestamptz;
alter table public.loans add column if not exists edited_at timestamptz;
alter table public.notification_settings add column if not exists edited_at timestamptz;
alter table public.projects add column if not exists edited_at timestamptz;
alter table public.recurring_rules add column if not exists edited_at timestamptz;
alter table public.savings_goals add column if not exists edited_at timestamptz;
alter table public.subscriptions add column if not exists edited_at timestamptz;
alter table public.transactions add column if not exists edited_at timestamptz;
alter table public.wishlist add column if not exists edited_at timestamptz;

-- When the change being saved was made. A device says how long ago that was,
-- so a wrong clock on it does not matter. No header means now.
create or replace function public.edit_time()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select now() - make_interval(secs => greatest(coalesce(
    (nullif(current_setting('request.headers', true), '')::json ->> 'x-edit-age-ms')::double precision,
    0
  ), 0) / 1000);
$$;

-- The margin covers network delay between two changes saved moments apart.
create or replace function public.stop_older_edit(p_stored timestamptz)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_stored > public.edit_time() + interval '5 seconds' then
    raise exception 'newer_edit' using errcode = 'PT409';
  end if;
end;
$$;

-- Arguments name the columns the app maintains itself, which are not edits.
create or replace function public.keep_newest_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_ignored text[] := array['updated_at', 'edited_at'] || coalesce(tg_argv, '{}');
begin
  -- Only a change sent straight to this table is somebody editing it. Balances
  -- and totals are changed by functions.
  if current_setting('request.path', true) is distinct from '/' || tg_table_name then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  if tg_op = 'DELETE' then
    perform public.stop_older_edit(old.edited_at);
    return old;
  end if;

  if to_jsonb(new) - v_ignored = to_jsonb(old) - v_ignored then
    return new;
  end if;

  if to_jsonb(old) ->> 'deleted_at' is not null then
    -- Deleted on two devices: it is already done.
    if to_jsonb(new) ->> 'deleted_at' is distinct from to_jsonb(old) ->> 'deleted_at' then
      return null;
    end if;
    raise exception 'deleted_elsewhere' using errcode = 'PT409';
  end if;

  perform public.stop_older_edit(old.edited_at);
  new.edited_at := public.edit_time();
  return new;
end;
$$;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'accounts', 'budgets', 'categories', 'debts', 'loans',
    'notification_settings', 'projects', 'recurring_rules', 'savings_goals',
    'subscriptions', 'wishlist'
  ] loop
    execute format('drop trigger if exists keep_newest_edit on public.%I', v_table);
    execute format(
      'create trigger keep_newest_edit before update or delete on public.%I '
      'for each row execute function public.keep_newest_edit(%s)',
      v_table,
      case v_table
        when 'accounts' then quote_literal('balance')
        when 'recurring_rules' then quote_literal('next_due_date')
        when 'savings_goals' then quote_literal('current_amount')
        else ''
      end
    );
  end loop;
end;
$$;

-- Transactions are saved through functions, so they check for themselves.
create or replace function public.update_transaction(
  p_id uuid,
  p_account_id uuid,
  p_category_id uuid,
  p_type text,
  p_amount numeric,
  p_date date,
  p_merchant_name text,
  p_note text,
  p_project_id uuid,
  p_savings_goal_id uuid,
  p_to_account_id uuid default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.transactions;
begin
  select * into v_old from public.transactions where id = p_id for update;

  if not found then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  -- A deletion is final. Saying so lets the device report what it skipped.
  if v_old.deleted_at is not null then
    raise exception 'deleted_elsewhere' using errcode = 'PT409';
  end if;

  perform public.stop_older_edit(v_old.edited_at);

  update public.transactions
  set account_id = p_account_id,
      category_id = p_category_id,
      type = p_type,
      amount = p_amount,
      date = p_date,
      merchant_name = p_merchant_name,
      note = p_note,
      project_id = p_project_id,
      savings_goal_id = p_savings_goal_id,
      to_account_id = p_to_account_id,
      edited_at = public.edit_time()
  where id = p_id;

  -- Reverse the old entry and apply the new one in a single pass.
  perform public.shift_account_balances(
    array[v_old.account_id, v_old.to_account_id, p_account_id, p_to_account_id],
    array[
      case when v_old.type = 'income' then -v_old.amount else v_old.amount end,
      -v_old.amount,
      case when p_type = 'income' then p_amount else -p_amount end,
      p_amount
    ]
  );

  perform public.recalculate_savings_goal(v_old.savings_goal_id);
  if p_savings_goal_id is distinct from v_old.savings_goal_id then
    perform public.recalculate_savings_goal(p_savings_goal_id);
  end if;
end;
$$;

create or replace function public.delete_transaction(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.transactions;
begin
  select * into v_old from public.transactions
  where id = p_id and deleted_at is null
  for update;

  -- Already deleted (or not the caller's): nothing to reverse.
  if not found then
    return;
  end if;

  -- An older delete does not remove a newer edit.
  perform public.stop_older_edit(v_old.edited_at);

  update public.transactions
  set deleted_at = now(), edited_at = public.edit_time()
  where id = p_id
  returning * into v_old;

  perform public.shift_account_balances(
    array[v_old.account_id, v_old.to_account_id],
    array[
      case when v_old.type = 'income' then -v_old.amount else v_old.amount end,
      -v_old.amount
    ]
  );
  perform public.recalculate_savings_goal(v_old.savings_goal_id);
  perform public.reverse_linked_records(v_old);
end;
$$;
