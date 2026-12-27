-- More default categories, and every account gets its own editable copy of
-- the defaults. Existing entries move to the copies; each move is recorded so
-- supabase/rollback/ can put it back.

-- 1. More shared defaults. No icon is stored: the app picks one from the name.
with defaults(name, color, type) as (
  values
    ('Groceries', '#65A30D', 'expense'),
    ('Fuel', '#EA580C', 'expense'),
    ('Mobile & Internet', '#0EA5E9', 'expense'),
    ('Insurance', '#4F46E5', 'expense'),
    ('Subscriptions', '#7C3AED', 'expense'),
    ('Travel', '#0891B2', 'expense'),
    ('Personal Care', '#DB2777', 'expense'),
    ('Family & Kids', '#D97706', 'expense'),
    ('Gifts & Donations', '#E11D48', 'expense'),
    ('EMI & Loans', '#475569', 'expense'),
    ('Taxes & Fees', '#78716C', 'expense'),
    ('Business', '#0F766E', 'income'),
    ('Interest & Dividends', '#15803D', 'income'),
    ('Gifts Received', '#BE185D', 'income'),
    ('Refunds', '#2563EB', 'income')
)
insert into public.categories (user_id, name, color, type, is_default)
select null, defaults.name, defaults.color, defaults.type, true
from defaults
where not exists (
  select 1
  from public.categories existing
  where existing.user_id is null
    and lower(existing.name) = lower(defaults.name)
);

-- 2. Which of a user's categories stands in for each shared one. A row here
-- also hides the shared one from that user, even after their copy is deleted.
create table if not exists public.category_copies (
  user_id uuid not null references public.profiles(id) on delete cascade,
  shared_id uuid not null references public.categories(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  created boolean not null,
  primary key (user_id, shared_id)
);

alter table public.category_copies enable row level security;

-- The categories rule below reads this table as the signed-in user.
revoke all on public.category_copies from anon, authenticated;
grant select on public.category_copies to authenticated;
grant all on public.category_copies to service_role;

drop policy if exists "category_copies: own rows" on public.category_copies;
create policy "category_copies: own rows"
on public.category_copies for select to authenticated
using ((select auth.uid()) = user_id);

-- What the one-time move changed. No policy: only the database owner reads it.
create table if not exists public.category_moves (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  old_category_id uuid not null,
  new_category_id uuid not null,
  moved_at timestamptz not null default now()
);

alter table public.category_moves enable row level security;
revoke all on public.category_moves from anon, authenticated;

create or replace function public.copy_default_categories(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  shared public.categories%rowtype;
  v_own uuid;
  v_created boolean;
begin
  for shared in
    select * from public.categories c
    where c.user_id is null
      and c.deleted_at is null
      and not exists (
        select 1 from public.category_copies copy
        where copy.user_id = p_user and copy.shared_id = c.id
      )
  loop
    -- A category the user already made with this name is used as it is.
    select c.id into v_own
    from public.categories c
    where c.user_id = p_user
      and c.deleted_at is null
      and lower(c.name) = lower(shared.name)
      and c.type in (shared.type, 'both')
    order by c.created_at
    limit 1;

    v_created := v_own is null;

    if v_created then
      insert into public.categories (user_id, name, icon, color, type, is_default)
      values (p_user, shared.name, shared.icon, shared.color, shared.type, false)
      returning id into v_own;
    end if;

    insert into public.category_copies (user_id, shared_id, category_id, created)
    values (p_user, shared.id, v_own, v_created);
  end loop;
end $$;

revoke all on function public.copy_default_categories(uuid)
from public, anon, authenticated;

create or replace function public.copy_categories_for_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.copy_default_categories(new.id);
  return new;
end $$;

revoke all on function public.copy_categories_for_new_profile()
from public, anon, authenticated;

drop trigger if exists copy_categories_for_new_profile on public.profiles;
create trigger copy_categories_for_new_profile
after insert on public.profiles
for each row execute function public.copy_categories_for_new_profile();

-- 3. Existing accounts: make the copies, then move what points at a shared one.
select public.copy_default_categories(id) from public.profiles;

with moved as (
  update public.transactions t
  set category_id = copy.category_id, updated_at = now()
  from public.category_copies copy
  where copy.user_id = t.user_id
    and copy.shared_id = t.category_id
    and copy.category_id is not null
  returning t.id, copy.shared_id, copy.category_id
)
insert into public.category_moves
  (table_name, row_id, old_category_id, new_category_id)
select 'transactions', id, shared_id, category_id from moved;

with moved as (
  update public.budgets b
  set category_id = copy.category_id, updated_at = now()
  from public.category_copies copy
  where copy.user_id = b.user_id
    and copy.shared_id = b.category_id
    and copy.category_id is not null
  returning b.id, copy.shared_id, copy.category_id
)
insert into public.category_moves
  (table_name, row_id, old_category_id, new_category_id)
select 'budgets', id, shared_id, category_id from moved;

with moved as (
  update public.subscriptions s
  set category_id = copy.category_id, updated_at = now()
  from public.category_copies copy
  where copy.user_id = s.user_id
    and copy.shared_id = s.category_id
    and copy.category_id is not null
  returning s.id, copy.shared_id, copy.category_id
)
insert into public.category_moves
  (table_name, row_id, old_category_id, new_category_id)
select 'subscriptions', id, shared_id, category_id from moved;

with moved as (
  update public.recurring_rules r
  set category_id = copy.category_id, updated_at = now()
  from public.category_copies copy
  where copy.user_id = r.user_id
    and copy.shared_id = r.category_id
    and copy.category_id is not null
  returning r.id, copy.shared_id, copy.category_id
)
insert into public.category_moves
  (table_name, row_id, old_category_id, new_category_id)
select 'recurring_rules', id, shared_id, category_id from moved;

with moved as (
  update public.transaction_splits s
  set category_id = copy.category_id
  from public.transactions t, public.category_copies copy
  where t.id = s.transaction_id
    and copy.user_id = t.user_id
    and copy.shared_id = s.category_id
    and copy.category_id is not null
  returning s.id, copy.shared_id, copy.category_id
)
insert into public.category_moves
  (table_name, row_id, old_category_id, new_category_id)
select 'transaction_splits', id, shared_id, category_id from moved;

-- 4. A change still waiting on a phone may name a shared category: it is
-- swapped for the user's own as it arrives.
create or replace function public.use_own_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_own uuid;
begin
  if new.category_id is null then
    return new;
  end if;

  if tg_table_name = 'transaction_splits' then
    select t.user_id into v_user
    from public.transactions t where t.id = new.transaction_id;
  else
    v_user := new.user_id;
  end if;

  select copy.category_id into v_own
  from public.category_copies copy
  where copy.user_id = v_user and copy.shared_id = new.category_id;

  if v_own is not null then
    new.category_id := v_own;
  end if;

  return new;
end $$;

revoke all on function public.use_own_category()
from public, anon, authenticated;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'transactions',
    'budgets',
    'subscriptions',
    'recurring_rules',
    'transaction_splits'
  ]
  loop
    execute format(
      'drop trigger if exists use_own_category on public.%I', v_table
    );
    execute format(
      'create trigger use_own_category before insert or update of category_id ' ||
      'on public.%I for each row execute function public.use_own_category()',
      v_table
    );
  end loop;
end $$;

-- 5. Each user sees their own categories, and only the shared ones they have
-- no copy of.
drop policy if exists "categories: shared defaults" on public.categories;
drop policy if exists "categories: readable rows" on public.categories;
create policy "categories: readable rows"
on public.categories for select to authenticated
using (
  (select auth.uid()) = user_id
  or (
    user_id is null
    and not exists (
      select 1 from public.category_copies copy
      where copy.user_id = (select auth.uid())
        and copy.shared_id = categories.id
    )
  )
);
