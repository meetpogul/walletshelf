-- Undoes 20261229000000_default_categories.sql. Run it once, as a whole.
-- Edits made to a copied category are lost: its entries go back to the shared
-- one. Categories the user made themselves are left alone.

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

    -- What was moved goes back where it was.
    execute format(
      'update public.%I r set category_id = m.old_category_id ' ||
      'from public.category_moves m ' ||
      'where m.table_name = %L and m.row_id = r.id ' ||
      'and r.category_id = m.new_category_id',
      v_table, v_table
    );
  end loop;
end $$;

-- Entries added since then that use a copy go to its shared category.
update public.transactions t set category_id = c.shared_id, updated_at = now()
from public.category_copies c
where c.created and t.category_id = c.category_id;

update public.budgets t set category_id = c.shared_id, updated_at = now()
from public.category_copies c
where c.created and t.category_id = c.category_id;

update public.subscriptions t set category_id = c.shared_id, updated_at = now()
from public.category_copies c
where c.created and t.category_id = c.category_id;

update public.recurring_rules t set category_id = c.shared_id, updated_at = now()
from public.category_copies c
where c.created and t.category_id = c.category_id;

update public.transaction_splits t set category_id = c.shared_id
from public.category_copies c
where c.created and t.category_id = c.category_id;

drop trigger if exists copy_categories_for_new_profile on public.profiles;

delete from public.categories cat
using public.category_copies c
where c.created and cat.id = c.category_id;

drop policy if exists "categories: readable rows" on public.categories;
create policy "categories: readable rows"
on public.categories for select to authenticated
using (user_id is null or (select auth.uid()) = user_id);

create policy "categories: shared defaults"
on public.categories for select to authenticated
using (user_id is null);

drop function if exists public.use_own_category();
drop function if exists public.copy_categories_for_new_profile();
drop function if exists public.copy_default_categories(uuid);
drop table if exists public.category_copies;
drop table if exists public.category_moves;

-- The added shared categories go too, unless something now uses them.
delete from public.categories cat
where cat.user_id is null
  and cat.name in (
    'Groceries', 'Fuel', 'Mobile & Internet', 'Insurance', 'Subscriptions',
    'Travel', 'Personal Care', 'Family & Kids', 'Gifts & Donations',
    'EMI & Loans', 'Taxes & Fees', 'Business', 'Interest & Dividends',
    'Gifts Received', 'Refunds'
  )
  and not exists (select 1 from public.transactions t where t.category_id = cat.id)
  and not exists (select 1 from public.budgets t where t.category_id = cat.id)
  and not exists (select 1 from public.subscriptions t where t.category_id = cat.id)
  and not exists (select 1 from public.recurring_rules t where t.category_id = cat.id)
  and not exists (select 1 from public.transaction_splits t where t.category_id = cat.id);
