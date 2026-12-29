-- A record may only point at records of the same person.

-- Foreign keys check that the linked row exists, not who owns it, and row level
-- security only checks the row being written. Someone who knew another person's
-- record id could link to it: that blocked the other account's deletion, and the
-- scheduler, which skips row level security, could copy their names and amounts.

-- First argument: where the row's owner comes from, "user_id" or, for tables
-- without one, "column:table" of the parent. Every other argument is
-- "column:table[,table]": the column and the tables its id may belong to.
CREATE OR REPLACE FUNCTION public.enforce_same_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  new_row jsonb := to_jsonb(new);
  old_row jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  owner_column text := split_part(tg_argv[0], ':', 1);
  owner_changed boolean;
  owner_id uuid;
  link_column text;
  link_table text;
  link_id uuid;
begin
  owner_changed := old_row is null
    or new_row ->> owner_column is distinct from old_row ->> owner_column;

  if owner_column = 'user_id' then
    owner_id := (new_row ->> 'user_id')::uuid;
  else
    execute format('select user_id from public.%I where id = $1', split_part(tg_argv[0], ':', 2))
    into owner_id
    using (new_row ->> owner_column)::uuid;
  end if;

  for i in 1 .. tg_nargs - 1 loop
    link_column := split_part(tg_argv[i], ':', 1);
    link_id := (new_row ->> link_column)::uuid;

    -- Only a link being set now is checked. A delete that clears one column
    -- must not fail because of another.
    if link_id is null
      or (not owner_changed
        and new_row ->> link_column is not distinct from old_row ->> link_column)
    then
      continue;
    end if;

    foreach link_table in array string_to_array(split_part(tg_argv[i], ':', 2), ',') loop
      declare
        link_owner uuid;
      begin
        execute format('select user_id from public.%I where id = $1', link_table)
        into link_owner
        using link_id;

        -- No owner means no such row, left to the foreign key, or a shared
        -- category.
        if link_owner is not null and link_owner is distinct from owner_id then
          raise exception 'Linked record not found'
            using errcode = 'foreign_key_violation';
        end if;
      end;
    end loop;
  end loop;

  return new;
end
$function$;

REVOKE ALL ON FUNCTION public.enforce_same_owner() FROM PUBLIC, anon, authenticated;

-- The "zz_" name makes it run after the triggers that may still change a link.
do $$
declare
  rule text[];
  arguments text;
begin
  foreach rule slice 1 in array array[
    ['transactions', 'user_id account_id:accounts to_account_id:accounts category_id:categories debt_id:debts debt_event_id:debt_events loan_id:loans project_id:projects recurring_id:recurring_rules savings_goal_id:savings_goals scheduled_event_id:scheduled_events subscription_id:subscriptions'],
    ['budgets', 'user_id category_id:categories'],
    ['wishlist', 'user_id savings_goal_id:savings_goals'],
    ['subscriptions', 'user_id account_id:accounts category_id:categories recurring_rule_id:recurring_rules'],
    ['loans', 'user_id account_id:accounts recurring_rule_id:recurring_rules'],
    ['loan_payments', 'user_id loan_id:loans transaction_id:transactions'],
    ['debts', 'user_id account_id:accounts recurring_rule_id:recurring_rules'],
    ['debt_events', 'user_id debt_id:debts transaction_id:transactions'],
    ['recurring_rules', 'user_id account_id:accounts category_id:categories linked_entity_id:loans,debts,subscriptions,recurring_rules'],
    ['scheduled_events', 'user_id recurring_rule_id:recurring_rules transaction_id:transactions'],
    ['notifications', 'user_id scheduled_event_id:scheduled_events related_entity_id:loans,debts,subscriptions,recurring_rules'],
    ['transaction_splits', 'transaction_id:transactions category_id:categories'],
    ['loan_prepayments', 'loan_id:loans transaction_id:transactions'],
    ['debt_reschedule_log', 'debt_id:debts scheduled_event_id:scheduled_events']
  ]
  loop
    select string_agg(quote_literal(part), ', ' order by position)
    into arguments
    from unnest(string_to_array(rule[2], ' ')) with ordinality as parts(part, position);

    execute format('drop trigger if exists zz_same_owner on public.%I', rule[1]);
    execute format(
      'create trigger zz_same_owner before insert or update on public.%I for each row execute function public.enforce_same_owner(%s)',
      rule[1], arguments);
  end loop;
end $$;
