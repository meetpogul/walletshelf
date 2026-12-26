-- A transaction and its account balance now change together, in one database
-- transaction. Creating with an id that was already saved, or deleting twice,
-- changes nothing, so a device can safely resend after a lost reply.
--
-- All functions run as the caller (security invoker), so row level security
-- limits them to the signed-in user's own rows.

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
  -- ("no key" so it does not deadlock with the foreign key check of an insert.)
  perform 1 from public.savings_goals where id = p_goal_id for no key update;

  update public.savings_goals as g
  set current_amount = t.total,
      is_achieved = t.total >= coalesce(g.target_amount, 0)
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

create or replace function public.shift_account_balance(
  p_account_id uuid,
  p_delta numeric
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.accounts
  set balance = balance + p_delta
  where id = p_account_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.create_transaction(
  p_id uuid,
  p_account_id uuid,
  p_category_id uuid,
  p_type text,
  p_amount numeric,
  p_date date,
  p_merchant_name text,
  p_note text,
  p_project_id uuid,
  p_savings_goal_id uuid
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.transactions (
    id, user_id, account_id, category_id, type, amount, date,
    merchant_name, note, project_id, savings_goal_id
  )
  values (
    coalesce(p_id, gen_random_uuid()), (select auth.uid()), p_account_id,
    p_category_id, p_type, p_amount, p_date,
    p_merchant_name, p_note, p_project_id, p_savings_goal_id
  )
  on conflict (id) do nothing
  returning id into v_id;

  if v_id is null then
    -- The same save arriving again: it has already been applied.
    if exists (select 1 from public.transactions where id = p_id) then
      return p_id;
    end if;
    raise exception 'Transaction id is not available' using errcode = '23505';
  end if;

  perform public.shift_account_balance(
    p_account_id,
    case when p_type = 'income' then p_amount else -p_amount end
  );
  perform public.recalculate_savings_goal(p_savings_goal_id);

  return v_id;
end;
$$;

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
  p_savings_goal_id uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.transactions;
  v_old_effect numeric;
  v_new_effect numeric;
begin
  select * into v_old from public.transactions where id = p_id for update;

  if not found then
    raise exception 'Transaction not found' using errcode = 'P0002';
  end if;

  -- A delete made elsewhere wins over a later edit.
  if v_old.deleted_at is not null then
    return;
  end if;

  update public.transactions
  set account_id = p_account_id,
      category_id = p_category_id,
      type = p_type,
      amount = p_amount,
      date = p_date,
      merchant_name = p_merchant_name,
      note = p_note,
      project_id = p_project_id,
      savings_goal_id = p_savings_goal_id
  where id = p_id;

  v_old_effect := case when v_old.type = 'income' then v_old.amount else -v_old.amount end;
  v_new_effect := case when p_type = 'income' then p_amount else -p_amount end;

  if v_old.account_id = p_account_id then
    if v_new_effect <> v_old_effect then
      perform public.shift_account_balance(p_account_id, v_new_effect - v_old_effect);
    end if;
  elsif v_old.account_id < p_account_id then
    -- Always lock accounts in the same order to avoid deadlocks.
    perform public.shift_account_balance(v_old.account_id, -v_old_effect);
    perform public.shift_account_balance(p_account_id, v_new_effect);
  else
    perform public.shift_account_balance(p_account_id, v_new_effect);
    perform public.shift_account_balance(v_old.account_id, -v_old_effect);
  end if;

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
  update public.transactions
  set deleted_at = now()
  where id = p_id and deleted_at is null
  returning * into v_old;

  -- Already deleted (or not the caller's): nothing to reverse.
  if not found then
    return;
  end if;

  perform public.shift_account_balance(
    v_old.account_id,
    case when v_old.type = 'income' then -v_old.amount else v_old.amount end
  );
  perform public.recalculate_savings_goal(v_old.savings_goal_id);
end;
$$;

revoke all on function public.recalculate_savings_goal(uuid) from public, anon;
revoke all on function public.shift_account_balance(uuid, numeric) from public, anon;
revoke all on function public.create_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
) from public, anon;
revoke all on function public.update_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
) from public, anon;
revoke all on function public.delete_transaction(uuid) from public, anon;

grant execute on function public.recalculate_savings_goal(uuid) to authenticated;
grant execute on function public.shift_account_balance(uuid, numeric) to authenticated;
grant execute on function public.create_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
) to authenticated;
grant execute on function public.update_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
) to authenticated;
grant execute on function public.delete_transaction(uuid) to authenticated;
