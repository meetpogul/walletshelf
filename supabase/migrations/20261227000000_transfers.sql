-- Moving money between two of your own accounts. A transfer is one row that
-- takes from account_id and adds to to_account_id; it is neither income nor
-- expense.
--
-- to_account_id deliberately has no foreign key: a second link from
-- transactions to accounts would make the "accounts(...)" embed ambiguous and
-- break reads by app versions that are already running. shift_account_balance
-- already refuses an account that is missing or not the caller's.

alter table public.transactions
  add column if not exists to_account_id uuid;

alter table public.transactions
  drop constraint if exists transactions_type_check;
alter table public.transactions
  add constraint transactions_type_check
  check (type in ('income', 'expense', 'transfer'));

alter table public.transactions
  drop constraint if exists transactions_transfer_check;
alter table public.transactions
  add constraint transactions_transfer_check
  check (
    (type = 'transfer') = (to_account_id is not null)
    and to_account_id is distinct from account_id
  );

-- Applies several balance changes at once, always in the same account order so
-- two writers cannot deadlock.
create or replace function public.shift_account_balances(
  p_account_ids uuid[],
  p_deltas numeric[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_move record;
begin
  for v_move in
    select account_id, sum(delta) as total
    from unnest(p_account_ids, p_deltas) as moves(account_id, delta)
    where account_id is not null
    group by account_id
    order by account_id
  loop
    if v_move.total <> 0 then
      perform public.shift_account_balance(v_move.account_id, v_move.total);
    end if;
  end loop;
end;
$$;

-- The new optional parameter needs the old signatures removed, otherwise a call
-- without it would match two functions.
drop function if exists public.create_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
);
drop function if exists public.update_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid
);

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
  p_savings_goal_id uuid,
  p_to_account_id uuid default null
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
    merchant_name, note, project_id, savings_goal_id, to_account_id
  )
  values (
    coalesce(p_id, gen_random_uuid()), (select auth.uid()), p_account_id,
    p_category_id, p_type, p_amount, p_date,
    p_merchant_name, p_note, p_project_id, p_savings_goal_id, p_to_account_id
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

  perform public.shift_account_balances(
    array[p_account_id, p_to_account_id],
    array[
      case when p_type = 'income' then p_amount else -p_amount end,
      p_amount
    ]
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
      savings_goal_id = p_savings_goal_id,
      to_account_id = p_to_account_id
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
  update public.transactions
  set deleted_at = now()
  where id = p_id and deleted_at is null
  returning * into v_old;

  -- Already deleted (or not the caller's): nothing to reverse.
  if not found then
    return;
  end if;

  perform public.shift_account_balances(
    array[v_old.account_id, v_old.to_account_id],
    array[
      case when v_old.type = 'income' then -v_old.amount else v_old.amount end,
      -v_old.amount
    ]
  );
  perform public.recalculate_savings_goal(v_old.savings_goal_id);
end;
$$;

revoke all on function public.shift_account_balances(uuid[], numeric[])
  from public, anon;
revoke all on function public.create_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid, uuid
) from public, anon;
revoke all on function public.update_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid, uuid
) from public, anon;

grant execute on function public.shift_account_balances(uuid[], numeric[])
  to authenticated;
grant execute on function public.create_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid, uuid
) to authenticated;
grant execute on function public.update_transaction(
  uuid, uuid, uuid, text, numeric, date, text, text, uuid, uuid, uuid
) to authenticated;
