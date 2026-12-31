-- A monthly bill dated the 31st is due on 28 February, then on 31 March again.
-- The day it belongs to is kept here, so a short month does not move it for good.
alter table public.recurring_rules
  add column if not exists anchor_day smallint
    check (anchor_day between 1 and 31);

create or replace function public.keep_anchor_day()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  new_day int := extract(day from new.next_due_date);
  month_end boolean := extract(day from new.next_due_date + 1) = 1;
begin
  if tg_op = 'UPDATE' and new.next_due_date = old.next_due_date then
    new.anchor_day := coalesce(new.anchor_day, new_day);
  elsif tg_op = 'UPDATE' and month_end and new_day < old.anchor_day then
    -- Cut short by the month, not a new day chosen by the person.
    new.anchor_day := old.anchor_day;
  else
    new.anchor_day := new_day;
  end if;

  return new;
end;
$$;

drop trigger if exists keep_anchor_day on public.recurring_rules;
create trigger keep_anchor_day
  before insert or update on public.recurring_rules
  for each row execute function public.keep_anchor_day();

update public.recurring_rules
set anchor_day = extract(day from next_due_date)
where anchor_day is null;

-- A loan already has its day (emi_day). Reversing a payment goes back one
-- month, which must land on that day too. "aa_" runs it before the trigger
-- that copies the loan's next date to its schedule.
create or replace function public.keep_emi_day()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  month_start date := date_trunc('month', new.next_emi_date)::date;
begin
  if new.next_emi_date is distinct from old.next_emi_date
     and new.emi_day = old.emi_day
     and new.emi_day is not null then
    new.next_emi_date := month_start + least(
      new.emi_day,
      extract(day from month_start + interval '1 month - 1 day')::int
    ) - 1;
  end if;

  return new;
end;
$$;

drop trigger if exists aa_keep_emi_day on public.loans;
create trigger aa_keep_emi_day
  before update on public.loans
  for each row execute function public.keep_emi_day();
