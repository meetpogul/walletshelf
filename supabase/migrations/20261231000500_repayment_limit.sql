-- Paying back more than is owed was taken without a word; only a settlement
-- asked first. A repayment now asks the same way.
create or replace function public.record_debt_event(
  p_debt_id uuid,
  p_event_type text,
  p_amount numeric,
  p_event_date date,
  p_account_id uuid,
  p_reduces_side text,
  p_notes text,
  p_allow_overpayment boolean default false,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_balance numeric(14, 2);
begin
  if not public.claim_request(p_request_id) then
    return null;
  end if;

  -- One event at a time per debt, so each sees the balance left by the last.
  perform 1 from public.debts where id = p_debt_id for update;

  if p_event_type in ('they_repaid', 'i_repaid') and not p_allow_overpayment then
    select coalesce(sum(balance_effect) filter (where not is_deleted), 0)
    into v_balance
    from public.debt_events
    where debt_id = p_debt_id;

    if p_amount > greatest(
      case when p_event_type = 'they_repaid' then v_balance else -v_balance end,
      0
    ) + 0.01 then
      raise exception 'Repayment is more than what is owed';
    end if;
  end if;

  return public.apply_debt_event(
    p_debt_id, p_event_type, p_amount, p_event_date, p_account_id,
    p_reduces_side, p_notes, p_allow_overpayment
  );
end;
$$;
